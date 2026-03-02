import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Plus,
  Heart,
  Stethoscope,
  Weight,
  Calendar,
  Baby,
} from "lucide-react";

const quickActions = [
  {
    title: "Add Pig",
    description: "Register a new pig",
    href: "/dashboard/pigs/new",
    icon: Plus,
    color: "bg-primary hover:bg-primary/90",
  },
  {
    title: "Record Breeding",
    description: "Log a breeding event",
    href: "/dashboard/breeding/new",
    icon: Heart,
    color: "bg-pink-600 hover:bg-pink-700",
  },
  {
    title: "Add Health Record",
    description: "Log treatment or checkup",
    href: "/dashboard/health/new",
    icon: Stethoscope,
    color: "bg-blue-600 hover:bg-blue-700",
  },
  {
    title: "Record Weight",
    description: "Update pig weights",
    href: "/dashboard/pigs?action=weight",
    icon: Weight,
    color: "bg-amber-600 hover:bg-amber-700",
  },
  {
    title: "Create Task",
    description: "Schedule a new task",
    href: "/dashboard/tasks/new",
    icon: Calendar,
    color: "bg-green-600 hover:bg-green-700",
  },
  {
    title: "Record Farrowing",
    description: "Log a new litter",
    href: "/dashboard/litters/new",
    icon: Baby,
    color: "bg-purple-600 hover:bg-purple-700",
  },
];

export function QuickActions() {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Quick Actions</CardTitle>
      </CardHeader>
      <CardContent className="grid gap-2">
        {quickActions.map((action) => (
          <Button
            key={action.href}
            variant="ghost"
            className="justify-start h-auto py-3 px-3"
            asChild
          >
            <Link href={action.href}>
              <div
                className={`p-2 rounded-md mr-3 ${action.color} text-white flex-shrink-0`}
              >
                <action.icon className="h-4 w-4" />
              </div>
              <div className="text-left">
                <div className="font-medium">{action.title}</div>
                <div className="text-xs text-muted-foreground">
                  {action.description}
                </div>
              </div>
            </Link>
          </Button>
        ))}
      </CardContent>
    </Card>
  );
}
