"use client";

import { Calendar } from "@/components/ui/calendar"
import { Plus, Clock, CheckCircle, AlertTriangle, Check } from "lucide-react";

import React from "react"

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import Link from "next/link";
import type { Task, Pig, Profile } from "@/lib/types/database";

const TASK_TYPES = [
  { value: "vaccination", label: "Vaccination" },
  { value: "deworming", label: "Deworming" },
  { value: "health_check", label: "Health Check" },
  { value: "breeding", label: "Breeding" },
  { value: "farrowing", label: "Farrowing Watch" },
  { value: "weaning", label: "Weaning" },
  { value: "feeding", label: "Feeding" },
  { value: "cleaning", label: "Cleaning" },
  { value: "maintenance", label: "Maintenance" },
  { value: "other", label: "Other" },
];

export default function TasksPage() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [pigs, setPigs] = useState<Pig[]>([]);
  const [staff, setStaff] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [activeTab, setActiveTab] = useState("pending");
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>("");
  const [formData, setFormData] = useState({
    title: "",
    description: "",
    task_type: "health_check",
    pig_id: "",
    due_date: new Date().toISOString().split("T")[0],
    priority: "medium",
    assigned_to: "",
  });

  const supabase = createClient();

  const fetchUser = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (authUser) {
      setUser(authUser);
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", authUser.id)
        .single();
      if (profile) setUserRole(profile.role);
    }
  };

  const fetchData = async () => {
    setLoading(true);

    const [tasksRes, pigsRes, staffRes] = await Promise.all([
      supabase
        .from("tasks")
        .select(
          `
          *,
          pig:pigs(id, tag_number, name),
          assigned:profiles!tasks_assigned_to_fkey(id, full_name)
        `
        )
        .order("due_date", { ascending: true })
        .limit(100),
      supabase
        .from("pigs")
        .select("id, tag_number, name")
        .eq("status", "active"),
      supabase.from("profiles").select("id, full_name").eq("is_active", true),
    ]);

    if (tasksRes.data) setTasks(tasksRes.data);
    if (pigsRes.data) setPigs(pigsRes.data);
    if (staffRes.data) setStaff(staffRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchUser();
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSaving(true);

    const { error } = await supabase.from("tasks").insert({
      title: formData.title,
      description: formData.description || null,
      task_type: formData.task_type,
      pig_id: formData.pig_id || null,
      due_date: formData.due_date,
      priority: formData.priority,
      assigned_to: formData.assigned_to || null,
      status: "pending",
      created_by: user.id,
    });

    if (!error) {
      setDialogOpen(false);
      setFormData({
        title: "",
        description: "",
        task_type: "health_check",
        pig_id: "",
        due_date: new Date().toISOString().split("T")[0],
        priority: "medium",
        assigned_to: "",
      });
      fetchData();
    }

    setSaving(false);
  };

  const completeTask = async (taskId: string) => {
    await supabase
      .from("tasks")
      .update({
        status: "completed",
        completed_at: new Date().toISOString(),
      })
      .eq("id", taskId);
    fetchData();
  };

  const getPriorityBadge = (priority: string) => {
    switch (priority) {
      case "high":
        return <Badge className="bg-destructive text-destructive-foreground">High</Badge>;
      case "medium":
        return <Badge className="bg-accent text-accent-foreground">Medium</Badge>;
      case "low":
        return <Badge variant="secondary">Low</Badge>;
      default:
        return <Badge variant="outline">{priority}</Badge>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pending":
        return <Badge variant="secondary">Pending</Badge>;
      case "in_progress":
        return <Badge className="bg-primary text-primary-foreground">In Progress</Badge>;
      case "completed":
        return <Badge className="bg-success text-success-foreground">Completed</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const isOverdue = (dueDate: string, status: string) => {
    if (status === "completed") return false;
    return new Date(dueDate) < new Date(new Date().toDateString());
  };

  const filteredTasks = tasks.filter((task) => {
    // Managers and owners see all tasks
    if (userRole === "manager" || userRole === "owner") {
      if (activeTab === "pending") return task.status !== "completed" && task.status !== "pending_approval";
      if (activeTab === "approval") return task.status === "pending_approval";
      if (activeTab === "completed") return task.status === "completed";
      if (activeTab === "overdue") return isOverdue(task.due_date, task.status || "pending");
      return true;
    }

    // Employees and vets only see tasks assigned to them
    if (activeTab === "pending") return (task as any).assigned?.id === user?.id && task.status !== "completed";
    if (activeTab === "completed") return (task as any).assigned?.id === user?.id && task.status === "completed";
    if (activeTab === "overdue") return (task as any).assigned?.id === user?.id && isOverdue(task.due_date, task.status || "pending");
    return (task as any).assigned?.id === user?.id;
  });

  const stats = {
    total: tasks.length,
    pending: tasks.filter((t) => t.status === "pending").length,
    completed: tasks.filter((t) => t.status === "completed").length,
    overdue: tasks.filter((t) => isOverdue(t.due_date, t.status || "pending")).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tasks</h1>
          <p className="text-muted-foreground">
            Manage farm tasks and activities
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Task
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Create New Task</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Title *</Label>
                <Input
                  value={formData.title}
                  onChange={(e) =>
                    setFormData({ ...formData, title: e.target.value })
                  }
                  placeholder="Task title"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Task Type *</Label>
                <Select
                  value={formData.task_type}
                  onValueChange={(v) =>
                    setFormData({ ...formData, task_type: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {TASK_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Related Pig</Label>
                <Select
                  value={formData.pig_id}
                  onValueChange={(v) => setFormData({ ...formData, pig_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select pig (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {pigs.map((pig) => (
                      <SelectItem key={pig.id} value={pig.id}>
                        {pig.tag_number} - {pig.name || "Unnamed"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Due Date *</Label>
                <Input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) =>
                    setFormData({ ...formData, due_date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Priority</Label>
                <Select
                  value={formData.priority}
                  onValueChange={(v) =>
                    setFormData({ ...formData, priority: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Assign To</Label>
                <Select
                  value={formData.assigned_to}
                  onValueChange={(v) =>
                    setFormData({ ...formData, assigned_to: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select staff member" />
                  </SelectTrigger>
                  <SelectContent>
                    {staff.map((person) => (
                      <SelectItem key={person.id} value={person.id}>
                        {person.full_name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Description</Label>
                <Textarea
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  placeholder="Task details..."
                  rows={3}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Create Task"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Tasks
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{stats.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold">{stats.pending}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">{stats.completed}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Approval
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">
                {tasks.filter((t) => t.status === "pending_approval").length}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overdue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">{stats.overdue}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-4">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="pending">Pending</TabsTrigger>
              {(userRole === "manager" || userRole === "owner") && (
                <TabsTrigger value="approval">Pending Approval</TabsTrigger>
              )}
              <TabsTrigger value="completed">Completed</TabsTrigger>
              <TabsTrigger value="overdue">Overdue</TabsTrigger>
              <TabsTrigger value="all">All</TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab} className="mt-0">
              {loading ? (
                <div className="p-8 text-center text-muted-foreground">
                  Loading...
                </div>
              ) : filteredTasks.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  No tasks found in this category.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Title</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Pig</TableHead>
                        <TableHead>Due Date</TableHead>
                        <TableHead>Priority</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredTasks.map((task) => (
                        <TableRow
                          key={task.id}
                          className={
                            isOverdue(task.due_date, task.status || "pending")
                              ? "bg-destructive/5 hover:bg-destructive/10 cursor-pointer"
                              : "hover:bg-muted/50 cursor-pointer"
                          }
                          asChild
                        >
                          <Link href={`/dashboard/tasks/${task.id}`}>
                            <TableCell className="font-medium">
                              {task.title}
                            </TableCell>
                            <TableCell className="capitalize">
                              {task.task_type?.replace("_", " ")}
                            </TableCell>
                            <TableCell>
                              {(task as any).pig?.tag_number || "-"}
                            </TableCell>
                            <TableCell>
                              {new Date(task.due_date).toLocaleDateString()}
                            </TableCell>
                            <TableCell>
                              {getPriorityBadge(task.priority || "medium")}
                            </TableCell>
                            <TableCell>
                              {getStatusBadge(task.status || "pending")}
                            </TableCell>
                            <TableCell>
                              <Button
                                size="sm"
                                variant="outline"
                                onClick={(e) => {
                                  e.preventDefault();
                                  if (task.status !== "completed") {
                                    completeTask(task.id);
                                  }
                                }}
                                disabled={task.status === "completed"}
                              >
                                <Check className="h-4 w-4 mr-1" />
                                Details
                              </Button>
                            </TableCell>
                          </Link>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
