import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, ArrowRight } from "lucide-react";
import { format, isToday, isTomorrow, isPast } from "date-fns";

interface Task {
  id: string;
  title: string;
  task_type: string;
  due_date: string;
  priority: string;
  status: string;
  pigs?: { tag_number: string; name: string | null } | null;
}

interface UpcomingTasksProps {
  tasks: Task[];
}

const priorityColors: Record<string, string> = {
  low: "bg-muted text-muted-foreground",
  medium: "bg-amber-100 text-amber-700",
  high: "bg-orange-100 text-orange-700",
  urgent: "bg-red-100 text-red-700",
};

const taskTypeLabels: Record<string, string> = {
  heat_check: "Heat Check",
  breeding: "Breeding",
  pregnancy_check: "Pregnancy Check",
  farrowing_prep: "Farrowing Prep",
  farrowing: "Farrowing",
  weaning: "Weaning",
  vaccination: "Vaccination",
  deworming: "Deworming",
  weight_check: "Weight Check",
  health_check: "Health Check",
  feeding: "Feeding",
  medication: "Medication",
  pen_cleaning: "Pen Cleaning",
  custom: "Custom",
};

export function UpcomingTasks({ tasks }: UpcomingTasksProps) {
  const formatDueDate = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isToday(date)) return "Today";
    if (isTomorrow(date)) return "Tomorrow";
    if (isPast(date)) return "Overdue";
    return format(date, "MMM d");
  };

  const getDueDateColor = (dateStr: string) => {
    const date = new Date(dateStr);
    if (isPast(date) && !isToday(date)) return "text-destructive";
    if (isToday(date)) return "text-amber-600";
    return "text-muted-foreground";
  };

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Calendar className="h-5 w-5" />
          Upcoming Tasks
        </CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/tasks">
            View all
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {tasks.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Calendar className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No upcoming tasks</p>
            <Button variant="link" asChild className="mt-2">
              <Link href="/dashboard/tasks">Create a task</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {tasks.map((task) => (
              <div
                key={task.id}
                className="flex items-center justify-between p-3 rounded-lg border bg-card hover:bg-accent/50 transition-colors"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 mb-1">
                    <p className="font-medium truncate">{task.title}</p>
                    <Badge
                      variant="secondary"
                      className={priorityColors[task.priority]}
                    >
                      {task.priority}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <span>{taskTypeLabels[task.task_type] || task.task_type}</span>
                    {task.pigs && (
                      <>
                        <span className="text-muted-foreground/50">|</span>
                        <span>
                          {task.pigs.name || task.pigs.tag_number}
                        </span>
                      </>
                    )}
                  </div>
                </div>
                <div className={`text-sm font-medium ${getDueDateColor(task.due_date)}`}>
                  {formatDueDate(task.due_date)}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
