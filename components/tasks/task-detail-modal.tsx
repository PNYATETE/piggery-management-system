'use client';

import React from "react"

import { useState, useEffect } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { AlertCircle, Check, Clock, Loader2, Upload } from 'lucide-react';
import Link from 'next/link';
import { TaskReminderForm } from './task-reminder-form';

export default function TaskDetailPage({ params }: { params: { id: string } }) {
  const [task, setTask] = useState<any>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [attachments, setAttachments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [user, setUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('');
  const supabase = createClient();

  useEffect(() => {
    fetchTaskData();
    fetchUser();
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

  const fetchTaskData = async () => {
    try {
      // Fetch task
      const { data: taskData, error: taskError } = await supabase
        .from('tasks')
        .select(`
          *,
          assigned_to:profiles(full_name, role),
          created_by_user:profiles!created_by(full_name),
          pig:pigs(tag_number),
          litter:litters(litter_number),
          pen:pens(name)
        `)
        .eq('id', params.id)
        .single();

      if (taskError) throw taskError;
      setTask(taskData);

      // Fetch comments
      const { data: commentsData } = await supabase
        .from('task_comments')
        .select('*, user:profiles(full_name)')
        .eq('task_id', params.id)
        .order('created_at', { ascending: true });

      if (commentsData) setComments(commentsData);

      // Fetch attachments
      const { data: attachmentsData } = await supabase
        .from('task_attachments')
        .select('*, uploaded_by_user:profiles(full_name)')
        .eq('task_id', params.id)
        .order('created_at', { ascending: true });

      if (attachmentsData) setAttachments(attachmentsData);
    } catch (error) {
      console.error('Error fetching task:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAddComment = async () => {
    if (!newComment.trim() || !user) return;

    setSubmitting(true);
    try {
      const { error } = await supabase.from('task_comments').insert({
        task_id: params.id,
        user_id: user.id,
        comment: newComment,
      });

      if (error) throw error;
      setNewComment('');
      await fetchTaskData();
    } catch (error) {
      console.error('Error adding comment:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !user) return;

    setSubmitting(true);
    try {
      // Upload file to Supabase storage
      const fileName = `${Date.now()}-${file.name}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('task-attachments')
        .upload(`${params.id}/${fileName}`, file);

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: urlData } = supabase.storage
        .from('task-attachments')
        .getPublicUrl(`${params.id}/${fileName}`);

      // Record attachment in database
      const { error: dbError } = await supabase.from('task_attachments').insert({
        task_id: params.id,
        uploaded_by: user.id,
        file_name: file.name,
        file_type: file.type,
        file_url: urlData.publicUrl,
        file_size: file.size,
      });

      if (dbError) throw dbError;
      await fetchTaskData();
    } catch (error) {
      console.error('Error uploading file:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmitForApproval = async () => {
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          status: 'pending_approval',
          completed_at: new Date().toISOString(),
          completed_by: user?.id,
          submitted_at: new Date().toISOString(),
          approval_escalation_level: 'none',
          manager_alert_sent: false,
          owner_alert_sent: false,
        })
        .eq('id', params.id);

      if (error) throw error;

      // Create notification for managers
      const { data: managers } = await supabase
        .from('profiles')
        .select('id, full_name')
        .in('role', ['manager', 'owner']);

      if (managers && managers.length > 0) {
        for (const manager of managers) {
          await supabase.from('notifications').insert({
            user_id: manager.id,
            task_id: params.id,
            title: 'New Task Submitted for Approval',
            message: `Task "${task.title}" has been submitted for your approval.`,
            notification_type: 'task_submission',
            action_url: `/dashboard/tasks/${params.id}`,
          });
        }
      }

      await fetchTaskData();
    } catch (error) {
      console.error('Error submitting task:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleApproveTask = async () => {
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: 'completed' })
        .eq('id', params.id);

      if (error) throw error;
      await fetchTaskData();
    } catch (error) {
      console.error('Error approving task:', error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRejectTask = async () => {
    setSubmitting(true);
    try {
      const { error } = await supabase
        .from('tasks')
        .update({ status: 'pending' })
        .eq('id', params.id);

      if (error) throw error;
      await fetchTaskData();
    } catch (error) {
      console.error('Error rejecting task:', error);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <Loader2 className="h-8 w-8 animate-spin" />
      </div>
    );
  }

  if (!task) {
    return (
      <div className="p-8">
        <AlertCircle className="h-8 w-8 text-destructive mb-4" />
        <p>Task not found</p>
        <Link href="/dashboard/tasks">
          <Button variant="outline" className="mt-4 bg-transparent">Back to Tasks</Button>
        </Link>
      </div>
    );
  }

  const canEdit = user?.id === task.assigned_to?.id || userRole === 'manager' || userRole === 'owner';
  const canApprove = userRole === 'manager' || userRole === 'owner';
  const isAssignedToUser = user?.id === task.assigned_to?.id;

  return (
    <div className="p-8 max-w-4xl mx-auto">
      <Link href="/dashboard/tasks">
        <Button variant="ghost" className="mb-6">← Back to Tasks</Button>
      </Link>

      <div className="grid gap-6">
        {/* Task Header */}
        <Card>
          <CardHeader>
            <div className="flex justify-between items-start">
              <div>
                <CardTitle>{task.title}</CardTitle>
                <CardDescription>{task.description}</CardDescription>
              </div>
              <Badge variant={task.status === 'completed' ? 'default' : task.status === 'pending_approval' ? 'secondary' : 'outline'}>
                {task.status}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-muted-foreground">Type</p>
                <p className="font-medium">{task.task_type}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Priority</p>
                <p className="font-medium">{task.priority}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Assigned To</p>
                <p className="font-medium">{task.assigned_to?.full_name}</p>
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Due Date</p>
                <p className="font-medium">{new Date(task.due_date).toLocaleDateString()}</p>
              </div>
              {task.pig && (
                <div>
                  <p className="text-sm text-muted-foreground">Pig</p>
                  <p className="font-medium">{task.pig.tag_number}</p>
                </div>
              )}
              {task.litter && (
                <div>
                  <p className="text-sm text-muted-foreground">Litter</p>
                  <p className="font-medium">{task.litter.litter_number}</p>
                </div>
              )}
              {task.pen && (
                <div>
                  <p className="text-sm text-muted-foreground">Pen</p>
                  <p className="font-medium">{task.pen.name}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Attachments */}
        <Card>
          <CardHeader>
            <CardTitle>Attachments</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {attachments.length > 0 ? (
              <div className="space-y-2">
                {attachments.map((att) => (
                  <div key={att.id} className="flex items-center justify-between p-2 bg-muted rounded">
                    <div>
                      <p className="font-medium text-sm">{att.file_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {att.uploaded_by_user?.full_name} • {(att.file_size / 1024).toFixed(2)} KB
                      </p>
                    </div>
                    <a href={att.file_url} target="_blank" rel="noopener noreferrer">
                      <Button variant="outline" size="sm">View</Button>
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No attachments yet</p>
            )}

            {isAssignedToUser && task.status !== 'completed' && (
              <div className="border-t pt-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Upload className="h-4 w-4" />
                  <span className="text-sm font-medium">Upload Photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleFileUpload}
                    disabled={submitting}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Comments */}
        <Card>
          <CardHeader>
            <CardTitle>Comments & Updates</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {comments.length > 0 ? (
              <div className="space-y-4">
                {comments.map((comment) => (
                  <div key={comment.id} className="p-4 bg-muted rounded">
                    <div className="flex justify-between items-start mb-2">
                      <p className="font-medium text-sm">{comment.user?.full_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(comment.created_at).toLocaleString()}
                      </p>
                    </div>
                    <p className="text-sm">{comment.comment}</p>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">No comments yet</p>
            )}

            {canEdit && task.status !== 'completed' && (
              <div className="border-t pt-4 space-y-2">
                <Textarea
                  placeholder="Add a comment or update..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  disabled={submitting}
                />
                <Button onClick={handleAddComment} disabled={submitting || !newComment.trim()}>
                  {submitting ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Check className="h-4 w-4 mr-2" />}
                  Add Comment
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Action Buttons */}
        <div className="flex gap-4 flex-wrap">
          {(userRole === 'manager' || userRole === 'owner') && (
            <TaskReminderForm taskId={task.id} task={task} onSuccess={fetchTaskData} />
          )}

          {isAssignedToUser && task.status === 'pending' && (
            <Button
              onClick={handleSubmitForApproval}
              disabled={submitting}
              className="gap-2"
            >
              {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
              Submit for Approval
            </Button>
          )}

          {canApprove && task.status === 'pending_approval' && (
            <>
              <Button
                onClick={handleApproveTask}
                disabled={submitting}
                className="gap-2"
              >
                {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                Approve
              </Button>
              <Button
                onClick={handleRejectTask}
                variant="outline"
                disabled={submitting}
              >
                Reject
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
