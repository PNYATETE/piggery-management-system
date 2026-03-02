import { createClient } from "@/lib/supabase/server";
import { headers } from "next/navigation";
import { DashboardStats } from "@/components/dashboard/stats";
import { RecentActivity } from "@/components/dashboard/recent-activity";
import { UpcomingTasks } from "@/components/dashboard/upcoming-tasks";
import { QuickActions } from "@/components/dashboard/quick-actions";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { CheckCircle2, Users, Shield, Zap } from "lucide-react";
import { demoStats, demoTasks, demoTeamMembers } from "@/lib/demo-data";

// Demo mode configuration
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === 'true'

export default async function DashboardPage() {
  const supabase = await createClient();
  const headerList = await headers();

  // Check for demo session cookie from "Try Demo" button
  const cookieHeader = headerList.get('cookie') || '';
  const demoSession = cookieHeader.includes('x-demo-session=true');

  // Determine if we're in demo mode (env var OR session cookie)
  const isDemo = DEMO_MODE || demoSession;

  // In demo mode, skip database queries and use mock data
  if (isDemo) {
    const stats = demoStats;
    const upcomingTasks = demoTasks;
    const recentActivity = [];
    const totalUsers = demoTeamMembers.length;

    const setupSteps = [
      {
        icon: Users,
        title: "Create Team",
        description: "Add managers, vets, and attendants to your farm",
        completed: totalUsers > 0,
        href: "/dashboard/users",
      },
      {
        icon: Shield,
        title: "Setup Farm",
        description: "Configure pens, breeds, and feed types",
        completed: true,
        href: "/dashboard/pigs",
      },
      {
        icon: Zap,
        title: "Configure Tasks",
        description: "Setup automated tasks and reminders",
        completed: true,
        href: "/dashboard/tasks",
      },
    ];

    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
          <p className="text-muted-foreground">
            Welcome to your piggery management system
          </p>
        </div>

        <DashboardStats stats={stats} />

        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <UpcomingTasks tasks={upcomingTasks || []} />
          </div>
          <div>
            <QuickActions />
          </div>
        </div>

        <RecentActivity records={recentActivity || []} />
      </div>
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user?.id)
    .single();

  const isOwner = profile?.role === "owner";
  
  // Fetch dashboard stats
  const [
    { count: totalPigs },
    { count: activeSows },
    { count: activeBoars },
    { data: pendingBreedings },
    { count: pendingTasks },
    { count: overdueTasks },
    { data: upcomingTasks },
    { data: recentActivity },
    { count: totalUsers },
  ] = await Promise.all([
    supabase
      .from("pigs")
      .select("*", { count: "exact", head: true })
      .eq("status", "active"),
    supabase
      .from("pigs")
      .select("*", { count: "exact", head: true })
      .eq("status", "active")
      .eq("pig_class", "sow"),
    supabase
      .from("pigs")
      .select("*", { count: "exact", head: true })
      .eq("status", "active")
      .eq("pig_class", "boar"),
    supabase
      .from("breeding_records")
      .select("*")
      .eq("result", "pregnant")
      .is("litter_id", null),
    supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("status", "pending"),
    supabase
      .from("tasks")
      .select("*", { count: "exact", head: true })
      .eq("status", "overdue"),
    supabase
      .from("tasks")
      .select("*, pigs(tag_number, name)")
      .in("status", ["pending", "in_progress"])
      .order("due_date", { ascending: true })
      .limit(5),
    supabase
      .from("health_records")
      .select("*, pigs(tag_number, name)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("profiles")
      .select("*", { count: "exact", head: true })
      .neq("id", user?.id),
  ]);

  const stats = {
    totalPigs: totalPigs || 0,
    activeSows: activeSows || 0,
    activeBoars: activeBoars || 0,
    pregnantSows: pendingBreedings?.length || 0,
    pendingTasks: pendingTasks || 0,
    overdueTasks: overdueTasks || 0,
  };

  const setupSteps = [
    {
      icon: Users,
      title: "Create Team",
      description: "Add managers, vets, and attendants to your farm",
      completed: totalUsers && totalUsers > 0,
      href: "/dashboard/users",
    },
    {
      icon: Shield,
      title: "Setup Farm",
      description: "Configure pens, breeds, and feed types",
      completed: totalPigs && totalPigs > 0,
      href: "/dashboard/pigs",
    },
    {
      icon: Zap,
      title: "Configure Tasks",
      description: "Setup automated tasks and reminders",
      completed: false,
      href: "/dashboard/tasks",
    },
  ];

  const completedSetups = setupSteps.filter(s => s.completed).length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Dashboard</h1>
        <p className="text-muted-foreground">
          Welcome to your piggery management system
        </p>
      </div>

      {isOwner && completedSetups < setupSteps.length && (
        <Card className="bg-primary/5 border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-primary" />
              Get Your Farm Started
            </CardTitle>
            <CardDescription>
              Complete these steps to fully setup your farm ({completedSetups}/{setupSteps.length} completed)
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 md:grid-cols-3">
              {setupSteps.map((step) => {
                const Icon = step.icon;
                return (
                  <Link key={step.title} href={step.href}>
                    <div className="p-4 rounded-lg border border-primary/20 bg-card hover:bg-muted/50 transition-colors cursor-pointer">
                      <div className="flex items-start justify-between mb-2">
                        <Icon className="h-5 w-5 text-primary" />
                        {step.completed && (
                          <CheckCircle2 className="h-5 w-5 text-success" />
                        )}
                      </div>
                      <h3 className="font-semibold text-sm mb-1">{step.title}</h3>
                      <p className="text-xs text-muted-foreground">{step.description}</p>
                    </div>
                  </Link>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      <DashboardStats stats={stats} />

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <UpcomingTasks tasks={upcomingTasks || []} />
        </div>
        <div>
          <QuickActions />
        </div>
      </div>

      <RecentActivity records={recentActivity || []} />
    </div>
  );
}
