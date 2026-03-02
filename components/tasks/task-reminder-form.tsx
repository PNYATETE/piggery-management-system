'use client';

import React from "react"

import { useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Bell } from 'lucide-react';
import { getReminderTypes, calculateReminderTime, getReminderMessage } from '@/lib/utils/reminders';

interface TaskReminderFormProps {
  taskId: string;
  task: any;
  onSuccess?: () => void;
}

export function TaskReminderForm({ taskId, task, onSuccess }: TaskReminderFormProps) {
  const supabase = createClient();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [reminderType, setReminderType] = useState('due_soon');
  const [customDate, setCustomDate] = useState('');
  const [users, setUsers] = useState<any[]>([]);
  const [selectedUsers, setSelectedUsers] = useState<string[]>([]);

  const handleOpenChange = async (newOpen: boolean) => {
    setOpen(newOpen);
    if (newOpen) {
      fetchUsers();
    }
  };

  const fetchUsers = async () => {
    const { data } = await supabase
      .from('profiles')
      .select('id, full_name, role')
      .eq('is_active', true)
      .order('full_name');
    if (data) setUsers(data);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedUsers.length === 0) return;

    setSaving(true);

    try {
      const reminders = selectedUsers.map((userId) => {
        const reminderTime = calculateReminderTime(new Date(task.due_date), reminderType);
        return {
          task_id: taskId,
          user_id: userId,
          reminder_type: reminderType,
          reminder_time: reminderTime.toISOString(),
          scheduled_for: reminderTime.toISOString().split('T')[0],
          reminder_method: 'in_app',
        };
      });

      const { error } = await supabase
        .from('task_reminders')
        .insert(reminders);

      if (error) throw error;

      // Create notifications for each selected user
      const notifications = selectedUsers.map((userId) => ({
        user_id: userId,
        task_id: taskId,
        title: 'Task Reminder Set',
        message: getReminderMessage(task, reminderType),
        notification_type: 'reminder_created',
        action_url: `/dashboard/tasks/${taskId}`,
      }));

      await supabase.from('notifications').insert(notifications);

      setOpen(false);
      setSelectedUsers([]);
      onSuccess?.();
    } catch (error) {
      console.error('Error creating reminders:', error);
    } finally {
      setSaving(false);
    }
  };

  const toggleUser = (userId: string) => {
    setSelectedUsers((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        <Button variant="outline" size="sm">
          <Bell className="h-4 w-4 mr-2" />
          Set Reminder
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Set Task Reminder</DialogTitle>
          <DialogDescription>
            Set reminders for team members about this task
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="reminder-type">Reminder Type</Label>
            <Select value={reminderType} onValueChange={setReminderType}>
              <SelectTrigger id="reminder-type">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {getReminderTypes().map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Notify Team Members</Label>
            <div className="border rounded-lg p-3 space-y-2 max-h-48 overflow-y-auto">
              {users.length === 0 ? (
                <p className="text-sm text-muted-foreground">No users available</p>
              ) : (
                users.map((user) => (
                  <div key={user.id} className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id={user.id}
                      checked={selectedUsers.includes(user.id)}
                      onChange={() => toggleUser(user.id)}
                      className="rounded"
                    />
                    <label
                      htmlFor={user.id}
                      className="flex-1 cursor-pointer text-sm"
                    >
                      {user.full_name} ({user.role})
                    </label>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="flex gap-2 justify-end">
            <Button
              type="button"
              variant="outline"
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={saving || selectedUsers.length === 0}>
              {saving ? 'Setting...' : 'Set Reminder'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
