'use client';

import { useEffect, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Bell, Trash2 } from 'lucide-react';

interface TaskReminder {
  id: string;
  task: { title: string; due_date: string };
  user: { full_name: string; role: string };
  reminder_type: string;
  scheduled_for: string;
  is_sent: boolean;
  sent_at: string;
}

export default function RemindersPage() {
  const supabase = createClient();
  const [reminders, setReminders] = useState<TaskReminder[]>([]);
  const [loading, setLoading] = useState(true);
  const [userRole, setUserRole] = useState('');
  const [activeTab, setActiveTab] = useState('upcoming');

  useEffect(() => {
    fetchUserRole();
    fetchReminders();
  }, []);

  const fetchUserRole = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      if (profile) setUserRole(profile.role);
    }
  };

  const fetchReminders = async () => {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    let query = supabase
      .from('task_reminders')
      .select(`
        id,
        task_id,
        user_id,
        reminder_type,
        scheduled_for,
        is_sent,
        sent_at,
        task:tasks(title, due_date),
        user:profiles(full_name, role)
      `);

    // If manager/owner, show all reminders; otherwise show only their own
    if (userRole !== 'manager' && userRole !== 'owner') {
      query = query.eq('user_id', user.id);
    }

    const { data } = await query.order('scheduled_for', { ascending: false });

    if (data) {
      setReminders(data as any);
    }
    setLoading(false);
  };

  const handleDeleteReminder = async (reminderId: string) => {
    if (!confirm('Delete this reminder?')) return;

    const { error } = await supabase
      .from('task_reminders')
      .delete()
      .eq('id', reminderId);

    if (!error) {
      fetchReminders();
    }
  };

  const filteredReminders = reminders.filter((reminder) => {
    const scheduledDate = new Date(reminder.scheduled_for);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (activeTab === 'upcoming') {
      return scheduledDate >= today && !reminder.is_sent;
    } else if (activeTab === 'sent') {
      return reminder.is_sent;
    } else if (activeTab === 'overdue') {
      return scheduledDate < today && !reminder.is_sent;
    }
    return true;
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Task Reminders</h1>
        <p className="text-muted-foreground mt-1">
          Manage and track task reminders for your team
        </p>
      </div>

      <div className="grid grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Upcoming
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">
                {reminders.filter((r) => {
                  const scheduledDate = new Date(r.scheduled_for);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return scheduledDate >= today && !r.is_sent;
                }).length}
              </span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Sent
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Bell className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">
                {reminders.filter((r) => r.is_sent).length}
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
              <Bell className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">
                {reminders.filter((r) => {
                  const scheduledDate = new Date(r.scheduled_for);
                  const today = new Date();
                  today.setHours(0, 0, 0, 0);
                  return scheduledDate < today && !r.is_sent;
                }).length}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>All Reminders</CardTitle>
          <CardDescription>
            Track all task reminders set for your team
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="upcoming">Upcoming</TabsTrigger>
              <TabsTrigger value="sent">Sent</TabsTrigger>
              <TabsTrigger value="overdue">Overdue</TabsTrigger>
            </TabsList>

            <TabsContent value={activeTab} className="space-y-4">
              {loading ? (
                <div className="text-center py-8 text-muted-foreground">
                  Loading reminders...
                </div>
              ) : filteredReminders.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No reminders found
                </div>
              ) : (
                <div className="border rounded-lg overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Task</TableHead>
                        <TableHead>Recipient</TableHead>
                        <TableHead>Type</TableHead>
                        <TableHead>Scheduled For</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead className="w-12">Action</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {filteredReminders.map((reminder) => (
                        <TableRow key={reminder.id}>
                          <TableCell className="font-medium">
                            {(reminder.task as any).title}
                          </TableCell>
                          <TableCell>
                            {(reminder.user as any).full_name}
                          </TableCell>
                          <TableCell className="capitalize">
                            <Badge variant="outline">
                              {reminder.reminder_type.replace('_', ' ')}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {new Date(reminder.scheduled_for).toLocaleDateString()}
                          </TableCell>
                          <TableCell>
                            {reminder.is_sent ? (
                              <Badge className="bg-success">Sent</Badge>
                            ) : (
                              <Badge variant="secondary">Pending</Badge>
                            )}
                          </TableCell>
                          <TableCell>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteReminder(reminder.id)}
                            >
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </TableCell>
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
