"use client";

import React from "react"

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, CheckCircle, Trash2, Plus, Calendar, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import type { UserRole } from "@/lib/types/database";

interface Profile {
  id: string;
  full_name: string;
  email: string;
  role: UserRole;
  is_active: boolean;
  created_at: string;
}

interface ScheduledTask {
  title: string;
  description: string;
  task_type: string;
  due_date: string;
  priority: string;
}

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

export default function UsersPage() {
  const supabase = createClient();
  const [users, setUsers] = useState<Profile[]>([]);
  const [currentUserRole, setCurrentUserRole] = useState<UserRole | null>(null);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [bulkDeleting, setBulkDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Form state
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("attendant");

  // Task scheduling state (owner only)
  const [scheduleTasks, setScheduleTasks] = useState(false);
  const [scheduledTasks, setScheduledTasks] = useState<ScheduledTask[]>([]);
  const [newTask, setNewTask] = useState<ScheduledTask>({
    title: "",
    description: "",
    task_type: "feeding",
    due_date: new Date().toISOString().split("T")[0],
    priority: "medium",
  });

  // Fetch current user and list of users
  useEffect(() => {
    const fetchData = async () => {
      try {
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setError("Not authenticated");
          setLoading(false);
          return;
        }

        setCurrentUserId(user.id);

        // Get current user's role
        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        const userRole = profile?.role as UserRole;
        setCurrentUserRole(userRole);

        // Only allow owners and managers to access this page
        if (userRole !== "owner" && userRole !== "manager") {
          setError("You do not have permission to manage users");
          setLoading(false);
          return;
        }

        // Fetch all users
        const { data: allUsers, error: usersError } = await supabase
          .from("profiles")
          .select("*")
          .order("created_at", { ascending: false });

        if (usersError) throw usersError;

        setUsers(allUsers || []);
        setError(null);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [supabase]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!fullName || !email || !password) {
      setError("All fields are required");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters");
      return;
    }

    setCreating(true);

    try {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        setError("Not authenticated");
        return;
      }

      const response = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          fullName,
          role,
          adminUserId: user.id, // Pass current user's ID for authorization
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to create user");
        return;
      }

      const newUserId = data.userId;

      // Create scheduled tasks for the new user if any
      if (scheduleTasks && scheduledTasks.length > 0 && currentUserId) {
        for (const task of scheduledTasks) {
          await supabase.from("tasks").insert({
            title: task.title,
            description: task.description,
            task_type: task.task_type,
            due_date: task.due_date,
            priority: task.priority,
            assigned_to: newUserId,
            created_by: currentUserId,
            status: "pending",
          });
        }
      }

      // Add new user to list
      const newUser: Profile = {
        id: newUserId,
        full_name: fullName,
        email,
        role,
        is_active: true,
        created_at: new Date().toISOString(),
      };

      setUsers([newUser, ...users]);
      const taskMsg = scheduledTasks.length > 0 ? ` with ${scheduledTasks.length} scheduled task(s)` : "";
      setSuccess(`User ${fullName} created successfully with role: ${role}${taskMsg}`);

      // Reset form
      setFullName("");
      setEmail("");
      setPassword("");
      setRole("attendant");
      setScheduleTasks(false);
      setScheduledTasks([]);
      setNewTask({
        title: "",
        description: "",
        task_type: "feeding",
        due_date: new Date().toISOString().split("T")[0],
        priority: "medium",
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setCreating(false);
    }
  };

  const handleDeleteUser = async (userId: string, userName: string) => {
    if (!window.confirm(`Are you sure you want to delete ${userName}? This action cannot be undone.`)) {
      return;
    }

    setDeleting(userId);
    setError(null);
    setSuccess(null);

    try {
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) {
        setError("Not authenticated");
        setDeleting(null);
        return;
      }

      const response = await fetch("/api/users/delete", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          requestingUserId: user.id,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to delete user");
        setDeleting(null);
        return;
      }

      // Remove user from list
      setUsers(users.filter((u) => u.id !== userId));
      setSuccess(`User ${userName} deleted successfully`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setDeleting(null);
    }
  };

  const addScheduledTask = () => {
    if (!newTask.title) return;
    setScheduledTasks([...scheduledTasks, { ...newTask }]);
    setNewTask({
      title: "",
      description: "",
      task_type: "feeding",
      due_date: new Date().toISOString().split("T")[0],
      priority: "medium",
    });
  };

  const removeScheduledTask = (index: number) => {
    setScheduledTasks(scheduledTasks.filter((_, i) => i !== index));
  };

  const handleBulkDeleteAllUsers = async () => {
    if (!window.confirm(
      "WARNING: This will delete ALL other users. You will be the only user left. This action cannot be undone. Are you sure?"
    )) {
      return;
    }

    setBulkDeleting(true);
    setError(null);
    setSuccess(null);

    try {
      if (!currentUserId) {
        setError("Unable to identify current user");
        setBulkDeleting(false);
        return;
      }

      const response = await fetch("/api/users/bulk-delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentUserId,
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        setError(data.error || "Failed to delete users");
        setBulkDeleting(false);
        return;
      }

      // Remove all users except current from list
      setUsers(users.filter((u) => u.id === currentUserId));
      setSuccess(`Successfully deleted ${data.deletedCount} users`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setBulkDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 p-8">
      <div>
        <h1 className="text-3xl font-bold text-foreground">User Management</h1>
        <p className="text-muted-foreground mt-2">
          Create and manage farm staff accounts
        </p>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="bg-success/10 border-success text-success">
          <CheckCircle className="h-4 w-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Create New User</CardTitle>
          <CardDescription>Add a new staff member to the farm</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleCreateUser} className="space-y-4 max-w-md">
            <div className="space-y-2">
              <Label htmlFor="fullName">Full Name</Label>
              <Input
                id="fullName"
                type="text"
                placeholder="John Doe"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={creating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="john@farm.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={creating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="Temporary password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                disabled={creating}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="role">Role</Label>
              <Select
                value={role}
                onValueChange={(value) => setRole(value as UserRole)}
                disabled={creating}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select role" />
                </SelectTrigger>
                <SelectContent>
                  {currentUserRole === "owner" && (
                    <>
                      <SelectItem value="owner">Owner</SelectItem>
                      <SelectItem value="manager">Manager</SelectItem>
                    </>
                  )}
                  <SelectItem value="veterinarian">Veterinarian</SelectItem>
                  <SelectItem value="attendant">Attendant</SelectItem>
                </SelectContent>
              </Select>
            </div>

            {/* Task Scheduling - Owner Only */}
            {currentUserRole === "owner" && (
              <div className="space-y-4 pt-4 border-t">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="scheduleTasks"
                    checked={scheduleTasks}
                    onCheckedChange={(checked) => setScheduleTasks(checked as boolean)}
                    disabled={creating}
                  />
                  <Label htmlFor="scheduleTasks" className="font-medium flex items-center gap-2">
                    <Calendar className="h-4 w-4" />
                    Schedule Tasks for New Employee
                  </Label>
                </div>

                {scheduleTasks && (
                  <div className="space-y-4 p-4 bg-muted/50 rounded-lg">
                    <div className="grid grid-cols-2 gap-3">
                      <div className="col-span-2">
                        <Label htmlFor="taskTitle">Task Title</Label>
                        <Input
                          id="taskTitle"
                          placeholder="e.g., Morning Feeding Round"
                          value={newTask.title}
                          onChange={(e) => setNewTask({ ...newTask, title: e.target.value })}
                          disabled={creating}
                        />
                      </div>
                      <div>
                        <Label htmlFor="taskType">Type</Label>
                        <Select
                          value={newTask.task_type}
                          onValueChange={(value) => setNewTask({ ...newTask, task_type: value })}
                          disabled={creating}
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
                      <div>
                        <Label htmlFor="taskPriority">Priority</Label>
                        <Select
                          value={newTask.priority}
                          onValueChange={(value) => setNewTask({ ...newTask, priority: value })}
                          disabled={creating}
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Low</SelectItem>
                            <SelectItem value="medium">Medium</SelectItem>
                            <SelectItem value="high">High</SelectItem>
                            <SelectItem value="urgent">Urgent</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <Label htmlFor="taskDueDate">Due Date</Label>
                        <Input
                          id="taskDueDate"
                          type="date"
                          value={newTask.due_date}
                          onChange={(e) => setNewTask({ ...newTask, due_date: e.target.value })}
                          disabled={creating}
                        />
                      </div>
                      <div className="flex items-end">
                        <Button
                          type="button"
                          variant="secondary"
                          onClick={addScheduledTask}
                          disabled={creating || !newTask.title}
                          className="w-full"
                        >
                          <Plus className="h-4 w-4 mr-1" />
                          Add Task
                        </Button>
                      </div>
                      <div className="col-span-2">
                        <Label htmlFor="taskDescription">Description (optional)</Label>
                        <Textarea
                          id="taskDescription"
                          placeholder="Task details..."
                          value={newTask.description}
                          onChange={(e) => setNewTask({ ...newTask, description: e.target.value })}
                          disabled={creating}
                          rows={2}
                        />
                      </div>
                    </div>

                    {scheduledTasks.length > 0 && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium">Scheduled Tasks ({scheduledTasks.length})</Label>
                        <div className="space-y-2 max-h-40 overflow-y-auto">
                          {scheduledTasks.map((task, index) => (
                            <div
                              key={index}
                              className="flex items-center justify-between p-2 bg-background rounded border"
                            >
                              <div className="flex-1">
                                <span className="font-medium text-sm">{task.title}</span>
                                <span className="text-xs text-muted-foreground ml-2">
                                  ({TASK_TYPES.find(t => t.value === task.task_type)?.label} - {task.due_date})
                                </span>
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeScheduledTask(index)}
                                className="h-6 w-6 p-0 text-destructive hover:text-destructive"
                              >
                                <X className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            <Button type="submit" disabled={creating} className="w-full">
              {creating ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Creating...
                </>
              ) : (
                "Create User"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Staff Members</CardTitle>
          <CardDescription>
            Total: {users.length} user{users.length !== 1 ? "s" : ""}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {users.length === 0 ? (
            <p className="text-muted-foreground text-center py-8">
              No users created yet
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Created</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((user) => (
                  <TableRow key={user.id}>
                    <TableCell className="font-medium">{user.full_name}</TableCell>
                    <TableCell>{user.email}</TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary capitalize">
                        {user.role}
                      </span>
                    </TableCell>
                    <TableCell>
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-success/10 text-success">
                        {user.is_active ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell className="text-sm text-muted-foreground">
                      {new Date(user.created_at).toLocaleDateString()}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteUser(user.id, user.full_name)}
                        disabled={deleting === user.id}
                        className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      >
                        {deleting === user.id ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <Trash2 className="h-4 w-4" />
                        )}
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {users.length > 1 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader>
            <CardTitle className="text-destructive">Danger Zone</CardTitle>
            <CardDescription>Delete all users except yourself</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-4">
              This will permanently delete all users except you. This action cannot be undone.
            </p>
            <Button
              variant="destructive"
              onClick={handleBulkDeleteAllUsers}
              disabled={bulkDeleting}
            >
              {bulkDeleting ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Deleting all users...
                </>
              ) : (
                <>
                  <Trash2 className="mr-2 h-4 w-4" />
                  Delete All Other Users
                </>
              )}
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
