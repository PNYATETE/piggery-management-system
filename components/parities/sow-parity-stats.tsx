"use client";

import { useEffect, useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2, TrendingUp, AlertCircle } from "lucide-react";
import type { Database } from "@/lib/types/database";
import { formatPercentage, getPerformanceRating } from "@/lib/utils/parity-calculations";

type ParityMetrics = Database["public"]["Views"]["sow_parity_metrics"]["Row"];
type LifetimeStats = Database["public"]["Views"]["sow_lifetime_piglet_stats"]["Row"];

interface SowParityStatsProps {
  sowId: string;
}

export function SowParityStats({ sowId }: SowParityStatsProps) {
  const [parityData, setParityData] = useState<{
    parityMetrics: ParityMetrics[];
    lifetimeStats: LifetimeStats | null;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchParityData();
  }, [sowId]);

  const fetchParityData = async () => {
    try {
      setLoading(true);
      const response = await fetch(`/api/parities?sow_id=${sowId}`);
      if (!response.ok) throw new Error("Failed to fetch parity data");
      const data = await response.json();
      setParityData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Error fetching data");
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card className="border-destructive">
        <CardContent className="flex items-center gap-2 py-4 text-destructive">
          <AlertCircle className="h-5 w-5" />
          <span>{error}</span>
        </CardContent>
      </Card>
    );
  }

  const { lifetimeStats, parityMetrics } = parityData || {};

  return (
    <div className="space-y-6">
      {/* Lifetime Statistics */}
      {lifetimeStats && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Lifetime Piglet Statistics
            </CardTitle>
            <CardDescription>
              {lifetimeStats.tag_number} - {lifetimeStats.name}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Total Parities</p>
                <p className="text-2xl font-bold">{lifetimeStats.total_parities}</p>
              </div>

              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Total Born Alive</p>
                <p className="text-2xl font-bold">{lifetimeStats.total_piglets_born_alive}</p>
              </div>

              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Total Weaned</p>
                <p className="text-2xl font-bold">{lifetimeStats.total_piglets_weaned}</p>
              </div>

              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Avg per Parity</p>
                <p className="text-2xl font-bold">{lifetimeStats.avg_piglets_per_parity}</p>
              </div>

              <div className="p-4 rounded-lg bg-muted/50">
                <p className="text-sm text-muted-foreground">Avg Weaned per Parity</p>
                <p className="text-2xl font-bold">{lifetimeStats.avg_piglets_weaned_per_parity}</p>
              </div>

              <div className="p-4 rounded-lg bg-blue-50 dark:bg-blue-950">
                <p className="text-sm text-muted-foreground">Overall Survival Rate</p>
                <div className="flex items-center gap-2 mt-1">
                  <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                    {lifetimeStats.overall_survival_rate_percent}%
                  </p>
                  <Badge variant="outline" className="text-xs">
                    {getPerformanceRating(lifetimeStats.overall_survival_rate_percent || 0)}
                  </Badge>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Parity Details */}
      {parityMetrics && parityMetrics.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Parity History</CardTitle>
            <CardDescription>Detailed metrics for each parity</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {parityMetrics.map((parity) => (
                <div key={parity.sow_parity_id} className="p-4 border rounded-lg hover:bg-muted/50 transition-colors">
                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <p className="font-semibold">Parity {parity.parity_number}</p>
                      <p className="text-sm text-muted-foreground">
                        {parity.farrowing_date ? new Date(parity.farrowing_date).toLocaleDateString() : "N/A"}
                      </p>
                    </div>
                    <Badge variant="outline" className="text-xs">
                      {parity.status || "Unknown"}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-sm">
                    <div>
                      <p className="text-muted-foreground">Born Alive</p>
                      <p className="font-semibold">{parity.piglets_born_alive || 0}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Stillbirths</p>
                      <p className="font-semibold">{parity.stillbirths || 0}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Pre-weaning Deaths</p>
                      <p className="font-semibold text-red-600">{parity.piglet_deaths_pre_weaning || 0}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Weaned</p>
                      <p className="font-semibold text-green-600">{parity.piglets_weaned || 0}</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-3 pt-3 border-t">
                    <div>
                      <p className="text-sm text-muted-foreground">Survival Rate</p>
                      <div className="flex items-center gap-2">
                        <p className="font-semibold text-lg">
                          {parity.piglet_survival_rate_percent}%
                        </p>
                        <Badge
                          variant="outline"
                          className="text-xs"
                        >
                          {getPerformanceRating(parity.piglet_survival_rate_percent || 0)}
                        </Badge>
                      </div>
                    </div>
                    <div>
                      <p className="text-sm text-muted-foreground">Farrowing Success</p>
                      <p className="font-semibold text-lg">
                        {parity.farrowing_success_rate_percent}%
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {!parityMetrics || parityMetrics.length === 0 && (
        <Card>
          <CardContent className="flex items-center justify-center py-8 text-muted-foreground">
            No parity records found for this sow.
          </CardContent>
        </Card>
      )}
    </div>
  );
}
