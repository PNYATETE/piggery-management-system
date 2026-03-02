import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Users,
  Heart,
  Calendar,
  AlertTriangle,
  CheckCircle,
  TrendingUp,
} from "lucide-react";

interface DashboardStatsProps {
  stats: {
    totalPigs: number;
    activeSows: number;
    activeBoars: number;
    pregnantSows: number;
    pendingTasks: number;
    overdueTasks: number;
  };
}

export function DashboardStats({ stats }: DashboardStatsProps) {
  const statCards = [
    {
      title: "Total Pigs",
      value: stats.totalPigs,
      icon: Users,
      description: "Active pigs in the farm",
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Active Sows",
      value: stats.activeSows,
      icon: Heart,
      description: "Breeding sows",
      color: "text-pink-600",
      bgColor: "bg-pink-100",
    },
    {
      title: "Active Boars",
      value: stats.activeBoars,
      icon: TrendingUp,
      description: "Breeding boars",
      color: "text-blue-600",
      bgColor: "bg-blue-100",
    },
    {
      title: "Pregnant Sows",
      value: stats.pregnantSows,
      icon: CheckCircle,
      description: "Expecting farrowings",
      color: "text-success",
      bgColor: "bg-green-100",
    },
    {
      title: "Pending Tasks",
      value: stats.pendingTasks,
      icon: Calendar,
      description: "Tasks to complete",
      color: "text-amber-600",
      bgColor: "bg-amber-100",
    },
    {
      title: "Overdue Tasks",
      value: stats.overdueTasks,
      icon: AlertTriangle,
      description: "Needs attention",
      color: "text-destructive",
      bgColor: "bg-red-100",
    },
  ];

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
      {statCards.map((stat) => (
        <Card key={stat.title}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              {stat.title}
            </CardTitle>
            <div className={`rounded-md p-2 ${stat.bgColor}`}>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stat.value}</div>
            <p className="text-xs text-muted-foreground">{stat.description}</p>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
