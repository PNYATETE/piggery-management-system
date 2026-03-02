'use client';

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Loader2, AlertTriangle, CheckCircle, Clock } from 'lucide-react';
import Link from 'next/link';

export default function ApprovalsPage() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [escalations, setEscalations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('');
  const supabase = createClient();

  useEffect(() => {
    fetchUser();
    fetchData();
  }, []);

  const fetchUser = async () => {
    const { data: { user: authUser } } = await supabase.auth.getUser();
    if (authUser) {
      setUser(authUser);
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', authUser.id)
        .single();
      if (profile) setUserRole(profile.role);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // Get pending approval tasks
      const { data: tasksData } = await supabase
        .from('tasks')
        .select(`
          *,
          assigned:profiles!tasks_assigned_to_fkey(id, full_name),
          created_by_user:profiles!created_by(full_name),
          pig:pigs(tag_number)
        `)
        .eq('status', 'pending_approval')
        .order('submitted_at', { ascending: true });

      if (tasksData) setTasks(tasksData);

      // Get escalations
      const { data: escalationsData } = await supabase
        .from('task_approval_escalations')
        .select(`
          *,
          task:tasks(id, title, submitted_at),
          escalated_to:profiles(full_name)
        `)
        .eq('is_acknowledged', false)
        .order('alert_sent_at', { ascending: false });

      if (escalationsData) setEscalations(escalationsData);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getTimeElapsed = (submittedAt: string) => {
    if (!submittedAt) return 'Unknown';
    const submitted = new Date(submittedAt);
    const now = new Date();
    const minutes = Math.floor((now.getTime() - submitted.getTime()) / (1000 * 60));
    const hours = Math.floor(minutes / 60);

    if (hours > 0) return `${hours}h ${minutes % 60}m`;
    return `${minutes}m`;
  };

  const getStatusColor = (submittedAt: string) => {
    if (!submittedAt) return 'default';
    const submitted = new Date(submittedAt);
    const now = new Date();
    const minutes = Math.floor((now.getTime() - submitted.getTime()) / (1000 * 60));

    if (minutes > 120) return 'destructive'; // Over 2 hours
    if (minutes > 60) return 'warning'; // Over 1 hour
    return 'secondary'; // Less than 1 hour
  };

  if (!user || (userRole !== 'manager' && userRole !== 'owner')) {
    return (
      <div className="p-8">
        <Card>
          <CardContent className="pt-6">
            <p className="text-muted-foreground">Access denied. Only managers and owners can view this page.</p>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8">
      {/* Escalations Alert */}
      {escalations.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="h-5 w-5" />
              Escalation Alerts ({escalations.length})
            </CardTitle>
            <CardDescription>Tasks that require immediate attention</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {escalations.map((escalation) => (
              <div key={escalation.id} className="p-4 border rounded-lg bg-background">
                <div className="flex justify-between items-start mb-2">
                  <div>
                    <p className="font-medium">{escalation.task?.title}</p>
                    <p className="text-sm text-muted-foreground">{escalation.escalation_reason}</p>
                  </div>
                  <Badge variant={escalation.escalation_level === 'owner' ? 'destructive' : 'warning'}>
                    {escalation.escalation_level.toUpperCase()}
                  </Badge>
                </div>
                <Link href={`/dashboard/tasks/${escalation.task_id}`}>
                  <Button variant="outline" size="sm">Review Task</Button>
                </Link>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      {/* Pending Approvals */}
      <div>
        <h2 className="text-2xl font-bold mb-4">Tasks Pending Approval ({tasks.length})</h2>
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <Loader2 className="h-8 w-8 animate-spin" />
          </div>
        ) : tasks.length === 0 ? (
          <Card>
            <CardContent className="pt-6 text-center">
              <CheckCircle className="h-12 w-12 text-success mx-auto mb-2" />
              <p className="text-muted-foreground">All caught up! No pending approvals.</p>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4">
            {tasks.map((task) => (
              <Card key={task.id} className={
                getStatusColor(task.submitted_at) === 'destructive' ? 'border-destructive/50 bg-destructive/5' : ''
              }>
                <CardContent className="pt-6">
                  <div className="flex justify-between items-start mb-4">
                    <div className="flex-1">
                      <p className="font-bold text-lg">{task.title}</p>
                      <p className="text-sm text-muted-foreground">{task.description}</p>
                      <div className="flex items-center gap-4 mt-3">
                        <span className="text-sm">
                          <span className="text-muted-foreground">Submitted by: </span>
                          <span className="font-medium">{task.assigned?.full_name}</span>
                        </span>
                        <span className="text-sm">
                          <span className="text-muted-foreground">Time pending: </span>
                          <span className="font-medium">{getTimeElapsed(task.submitted_at)}</span>
                        </span>
                        {task.pig && (
                          <span className="text-sm">
                            <span className="text-muted-foreground">Pig: </span>
                            <span className="font-medium">{task.pig.tag_number}</span>
                          </span>
                        )}
                      </div>
                    </div>
                    <Badge 
                      variant={getStatusColor(task.submitted_at) as any}
                      className="ml-4"
                    >
                      {getTimeElapsed(task.submitted_at)}
                    </Badge>
                  </div>
                  <Link href={`/dashboard/tasks/${task.id}`}>
                    <Button className="w-full">Review & Approve</Button>
                  </Link>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
