'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, AlertTriangle, Info, CheckCircle } from 'lucide-react';

interface ProfitAlert {
  id: string;
  sow_id: string;
  sow_tag: string;
  type: 'low_roi' | 'high_mortality' | 'low_production' | 'high_cost' | 'positive_trend';
  severity: 'critical' | 'warning' | 'info' | 'success';
  title: string;
  description: string;
  value: number;
  threshold: number;
  actionRequired: boolean;
}

interface ThresholdConfig {
  minROI: number;
  maxMortalityRate: number;
  minPigletsWeaned: number;
  maxCostPerPiglet: number;
}

const DEFAULT_THRESHOLDS: ThresholdConfig = {
  minROI: 0,
  maxMortalityRate: 25,
  minPigletsWeaned: 8,
  maxCostPerPiglet: 50,
};

export function ProfitAlertsSystem() {
  const [alerts, setAlerts] = useState<ProfitAlert[]>([]);
  const [loading, setLoading] = useState(true);
  const [thresholds, setThresholds] = useState<ThresholdConfig>(DEFAULT_THRESHOLDS);

  useEffect(() => {
    const fetchAlerts = async () => {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('sow_profit_summary')
          .select('*');

        if (data) {
          const generatedAlerts = generateAlerts((data as any[]), thresholds);
          setAlerts(generatedAlerts);
        }
      } catch (error) {
        console.error('Error fetching alerts:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchAlerts();
  }, [thresholds]);

  const generateAlerts = (sows: any[], thresholds: ThresholdConfig): ProfitAlert[] => {
    const alertsList: ProfitAlert[] = [];

    sows.forEach((sow) => {
      // Low ROI Alert
      if (sow.roi_percent < thresholds.minROI) {
        alertsList.push({
          id: `${sow.sow_id}-low-roi`,
          sow_id: sow.sow_id,
          sow_tag: sow.sow_tag,
          type: 'low_roi',
          severity: sow.roi_percent < -50 ? 'critical' : 'warning',
          title: 'Low Return on Investment',
          description: `${sow.sow_tag} has an ROI of ${sow.roi_percent.toFixed(1)}%, consider culling.`,
          value: sow.roi_percent,
          threshold: thresholds.minROI,
          actionRequired: true,
        });
      }

      // High Cost Alert
      const costPerPiglet = sow.total_costs / Math.max(sow.avg_piglets_weaned * sow.total_parities, 1);
      if (costPerPiglet > thresholds.maxCostPerPiglet) {
        alertsList.push({
          id: `${sow.sow_id}-high-cost`,
          sow_id: sow.sow_id,
          sow_tag: sow.sow_tag,
          type: 'high_cost',
          severity: 'warning',
          title: 'High Cost Per Piglet',
          description: `Cost per piglet weaned: $${costPerPiglet.toFixed(2)} (threshold: $${thresholds.maxCostPerPiglet})`,
          value: costPerPiglet,
          threshold: thresholds.maxCostPerPiglet,
          actionRequired: false,
        });
      }

      // Low Production Alert
      if (sow.avg_piglets_weaned < thresholds.minPigletsWeaned) {
        alertsList.push({
          id: `${sow.sow_id}-low-production`,
          sow_id: sow.sow_id,
          sow_tag: sow.sow_tag,
          type: 'low_production',
          severity: 'warning',
          title: 'Low Piglet Production',
          description: `Average piglets weaned: ${sow.avg_piglets_weaned.toFixed(1)} (target: ${thresholds.minPigletsWeaned})`,
          value: sow.avg_piglets_weaned,
          threshold: thresholds.minPigletsWeaned,
          actionRequired: true,
        });
      }

      // Positive Trend Alert
      if (sow.roi_percent > 100 && sow.total_parities >= 3) {
        alertsList.push({
          id: `${sow.sow_id}-positive`,
          sow_id: sow.sow_id,
          sow_tag: sow.sow_tag,
          type: 'positive_trend',
          severity: 'success',
          title: 'Excellent Performer',
          description: `${sow.sow_tag} has achieved ${sow.roi_percent.toFixed(0)}% ROI - excellent performer!`,
          value: sow.roi_percent,
          threshold: 100,
          actionRequired: false,
        });
      }
    });

    return alertsList;
  };

  const getAlertIcon = (type: ProfitAlert['type']) => {
    switch (type) {
      case 'low_roi':
      case 'high_cost':
      case 'low_production':
        return AlertCircle;
      case 'positive_trend':
        return CheckCircle;
      default:
        return Info;
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-50 border-red-200 text-red-700';
      case 'warning':
        return 'bg-orange-50 border-orange-200 text-orange-700';
      case 'success':
        return 'bg-green-50 border-green-200 text-green-700';
      default:
        return 'bg-blue-50 border-blue-200 text-blue-700';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 text-red-800';
      case 'warning':
        return 'bg-orange-100 text-orange-800';
      case 'success':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-blue-100 text-blue-800';
    }
  };

  const criticalAlerts = alerts.filter((a) => a.severity === 'critical');
  const warningAlerts = alerts.filter((a) => a.severity === 'warning');
  const successAlerts = alerts.filter((a) => a.severity === 'success');
  const infoAlerts = alerts.filter((a) => a.severity === 'info');

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle>Profit Alerts & Thresholds</CardTitle>
          <CardDescription>
            Automated alerts based on sow profitability and production metrics
          </CardDescription>
        </CardHeader>
      </Card>

      {/* Alert Summary */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-red-600">{criticalAlerts.length}</p>
              <p className="text-xs text-muted-foreground">Critical Alerts</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-orange-600">{warningAlerts.length}</p>
              <p className="text-xs text-muted-foreground">Warnings</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-600">{successAlerts.length}</p>
              <p className="text-xs text-muted-foreground">Excellent Performers</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold">{alerts.length}</p>
              <p className="text-xs text-muted-foreground">Total Alerts</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts List */}
      {loading ? (
        <div className="space-y-2">
          {[...Array(3)].map((_, i) => (
            <div key={i} className="h-20 bg-muted rounded-lg animate-pulse" />
          ))}
        </div>
      ) : alerts.length === 0 ? (
        <Card>
          <CardContent className="pt-6 text-center">
            <CheckCircle className="h-8 w-8 text-green-600 mx-auto mb-2" />
            <p className="text-sm font-medium">All sows are performing well!</p>
            <p className="text-xs text-muted-foreground">No alerts at this time</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-2">
          {[criticalAlerts, warningAlerts, successAlerts, infoAlerts]
            .filter((group) => group.length > 0)
            .map((group) =>
              group.map((alert) => {
                const IconComponent = getAlertIcon(alert.type);
                return (
                  <Card key={alert.id} className={`border-2 ${getAlertColor(alert.severity)}`}>
                    <CardContent className="pt-4">
                      <div className="flex items-start gap-3">
                        <IconComponent className="h-5 w-5 flex-shrink-0 mt-0.5" />
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-1">
                            <p className="font-semibold text-sm">{alert.title}</p>
                            <Badge className={getSeverityBadge(alert.severity)}>
                              {alert.severity.charAt(0).toUpperCase() + alert.severity.slice(1)}
                            </Badge>
                          </div>
                          <p className="text-sm">{alert.description}</p>
                          {alert.actionRequired && (
                            <p className="text-xs text-orange-600 font-medium mt-1">Action required</p>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            )}
        </div>
      )}
    </div>
  );
}
