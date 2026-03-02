'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  AlertCircle,
  Activity,
  Users,
  TrendingUp,
  BarChart3,
  Database,
} from 'lucide-react';

interface SystemOverview {
  totalPigs: number;
  activePigs: number;
  totalSows: number;
  totalBoars: number;
  totalUsers: number;
  totalRecords: number;
  totalBreedings: number;
  totalLitters: number;
  totalTasks: number;
  totalSales: number;
  totalHealthRecords: number;
  recentActivity: Array<{
    id: string;
    type: string;
    description: string;
    timestamp: string;
  }>;
}

export default function SystemOverviewPage() {
  const [data, setData] = useState<SystemOverview | null>(null);
  const [loading, setLoading] = useState(true);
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

        if (profile?.role === 'owner' || profile?.role === 'manager') {
          fetchSystemData();
        }
      }
    };

    fetchUserRole();
  }, []);

  const fetchSystemData = async () => {
    setLoading(true);

    const [
      pigsRes,
      usersRes,
      breedingRes,
      littersRes,
      tasksRes,
      salesRes,
      healthRes,
      recentActivityRes,
    ] = await Promise.all([
      supabase.from('pigs').select('id, pig_class, status'),
      supabase.from('profiles').select('id'),
      supabase.from('breeding_records').select('id'),
      supabase.from('litters').select('id'),
      supabase.from('tasks').select('id'),
      supabase.from('sales').select('id'),
      supabase.from('health_records').select('id'),
      supabase
        .from('health_records')
        .select('id, treatment_date')
        .order('treatment_date', { ascending: false })
        .limit(5),
    ]);

    const pigs = pigsRes.data || [];
    const users = usersRes.data || [];
    const breedings = breedingRes.data || [];
    const litters = littersRes.data || [];
    const tasks = tasksRes.data || [];
    const sales = salesRes.data || [];
    const healthRecords = healthRes.data || [];

    const totalPigs = pigs.length;
    const activePigs = pigs.filter((p) => p.status === 'active').length;
    const totalSows = pigs.filter((p) => p.pig_class === 'sow').length;
    const totalBoars = pigs.filter((p) => p.pig_class === 'boar').length;
    const totalRecords = (
      breedings.length +
      litters.length +
      tasks.length +
      sales.length +
      healthRecords.length
    );

    const recentActivity = (recentActivityRes.data || []).map((record) => ({
      id: record.id,
      type: 'Health Record',
      description: 'Animal treated',
      timestamp: new Date(record.treatment_date).toLocaleDateString(),
    }));

    setData({
      totalPigs,
      activePigs,
      totalSows,
      totalBoars,
      totalUsers: users.length,
      totalRecords,
      totalBreedings: breedings.length,
      totalLitters: litters.length,
      totalTasks: tasks.length,
      totalSales: sales.length,
      totalHealthRecords: healthRecords.length,
      recentActivity,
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
            <p className="text-sm">Only owners and managers can view system overview.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">Loading system overview...</p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <p className="text-muted-foreground">No system data available.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">System Overview</h1>
        <p className="text-muted-foreground">
          Complete view of all farm operations and records
        </p>
      </div>

      {/* Herd Stats */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Herd Status</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Pigs
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Users className="h-4 w-4 text-primary" />
                <span className="text-2xl font-bold">{data.totalPigs}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {data.activePigs} active
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Sows
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalSows}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Breeding females
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Boars
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalBoars}</div>
              <p className="text-xs text-muted-foreground mt-1">
                Breeding males
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-accent" />
                <span className="text-2xl font-bold">{data.totalUsers}</span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                System users
              </p>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Records Overview */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Records & Operations</h2>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Breeding Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-primary" />
                <span className="text-2xl font-bold">{data.totalBreedings}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Litters
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalLitters}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Tasks
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalTasks}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Sales
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{data.totalSales}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Health Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <AlertCircle className="h-4 w-4 text-destructive" />
                <span className="text-2xl font-bold">{data.totalHealthRecords}</span>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">
                Total Records
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center gap-2">
                <Database className="h-4 w-4 text-accent" />
                <span className="text-2xl font-bold">{data.totalRecords}</span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recent Activity */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Activity</CardTitle>
        </CardHeader>
        <CardContent>
          {data.recentActivity.length > 0 ? (
            <div className="space-y-3">
              {data.recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-center justify-between border-b pb-3">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {activity.type}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {activity.description}
                    </p>
                  </div>
                  <span className="text-xs text-muted-foreground">
                    {activity.timestamp}
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No recent activity</p>
          )}
        </CardContent>
      </Card>

      {/* System Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4" />
            System Information
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Data Points Tracked:</span>
            <span className="text-sm font-semibold text-foreground">
              {data.totalRecords} records
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Active Users:</span>
            <span className="text-sm font-semibold text-foreground">
              {data.totalUsers}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Farm Size:</span>
            <span className="text-sm font-semibold text-foreground">
              {data.totalPigs} pigs
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Active Rate:</span>
            <span className="text-sm font-semibold text-foreground">
              {data.totalPigs > 0
                ? ((data.activePigs / data.totalPigs) * 100).toFixed(1)
                : 0}
              %
            </span>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
