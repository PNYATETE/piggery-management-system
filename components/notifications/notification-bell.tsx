'use client';

import { useEffect, useState } from 'react';
import { Bell, X, Check, AlertCircle } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';

interface Notification {
  id: string;
  title: string;
  message?: string;
  is_read?: boolean;
  read_at?: string;
  created_at: string;
  notification_type?: string;
}

interface TaskNotification {
  id: string;
  message: string;
  notification_type: string;
  read_at?: string;
  sent_at: string;
  task?: {
    title: string;
    priority: string;
    due_date: string;
  };
}

export function NotificationBell() {
  const supabase = createClient();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [taskNotifications, setTaskNotifications] = useState<TaskNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetchNotifications();
    const channel = supabase
      .channel('notifications')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        () => {
          fetchNotifications();
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'task_notifications' },
        () => {
          fetchNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const fetchNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    // Fetch general notifications
    const { data: generalNotifs } = await supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(10);

    // Fetch task notifications
    const { data: taskNotifs } = await supabase
      .from('task_notifications')
      .select('*, task:task_id(title, priority, due_date)')
      .eq('recipient_id', user.id)
      .order('sent_at', { ascending: false })
      .limit(10);

    if (generalNotifs) {
      setNotifications(generalNotifs);
    }

    if (taskNotifs) {
      setTaskNotifications(taskNotifs);
    }

    // Calculate unread count
    const unreadGeneral = (generalNotifs || []).filter((n) => !n.is_read).length;
    const unreadTasks = (taskNotifs || []).filter((n) => !n.read_at).length;
    setUnreadCount(unreadGeneral + unreadTasks);
  };

  const markAsRead = async (notificationId: string, type: 'general' | 'task') => {
    if (type === 'general') {
      await supabase
        .from('notifications')
        .update({ is_read: true, read_at: new Date().toISOString() })
        .eq('id', notificationId);
    } else {
      await supabase
        .from('task_notifications')
        .update({ read_at: new Date().toISOString() })
        .eq('id', notificationId);
    }
    fetchNotifications();
  };

  const markAllAsRead = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    await supabase
      .from('notifications')
      .update({ is_read: true, read_at: new Date().toISOString() })
      .eq('user_id', user.id)
      .eq('is_read', false);

    await supabase
      .from('task_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('recipient_id', user.id)
      .is('read_at', null);

    fetchNotifications();
  };

  const deleteNotification = async (notificationId: string, type: 'general' | 'task') => {
    if (type === 'general') {
      await supabase
        .from('notifications')
        .delete()
        .eq('id', notificationId);
    } else {
      await supabase
        .from('task_notifications')
        .delete()
        .eq('id', notificationId);
    }
    fetchNotifications();
  };

  const allNotifs = [
    ...notifications.map(n => ({ ...n, type: 'general' as const })),
    ...taskNotifications.map(t => ({ ...t, type: 'task' as const })),
  ].sort((a, b) => new Date(b.created_at || b.sent_at).getTime() - new Date(a.created_at || a.sent_at).getTime());

  return (
    <DropdownMenu open={open} onOpenChange={setOpen}>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
        >
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <span className="absolute top-0 right-0 h-5 w-5 bg-destructive text-white text-xs font-bold rounded-full flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
        <div className="p-4 border-b flex justify-between items-center sticky top-0 bg-background">
          <h3 className="font-semibold">Notifications</h3>
          {unreadCount > 0 && (
            <Button
              variant="ghost"
              size="sm"
              onClick={markAllAsRead}
              className="text-xs"
            >
              Mark all as read
            </Button>
          )}
        </div>
        {allNotifs.length === 0 ? (
          <div className="p-8 text-center text-muted-foreground">
            No notifications yet
          </div>
        ) : (
          <div className="space-y-2 p-4">
            {allNotifs.map((notif: any) => {
              const isRead = notif.type === 'general' ? notif.is_read : notif.read_at;
              const timestamp = notif.type === 'general' ? notif.created_at : notif.sent_at;
              
              return (
                <div
                  key={notif.id}
                  className={`p-3 rounded-lg border cursor-pointer transition-colors ${
                    isRead
                      ? 'bg-muted/50 border-muted'
                      : 'bg-primary/5 border-primary/20'
                  }`}
                  onClick={() => !isRead && markAsRead(notif.id, notif.type)}
                >
                  <div className="flex justify-between items-start gap-2">
                    <div className="flex items-start gap-2 flex-1">
                      {notif.type === 'task' && notif.notification_type === 'escalation' && (
                        <AlertCircle className="h-4 w-4 text-destructive mt-0.5 flex-shrink-0" />
                      )}
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-sm">
                          {notif.type === 'general' ? notif.title : notif.task?.title || 'Task Update'}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {notif.type === 'general' ? notif.message : notif.message}
                        </p>
                        {notif.task?.priority && (
                          <Badge className="text-xs mt-2" variant="secondary">
                            {notif.task.priority}
                          </Badge>
                        )}
                        <p className="text-xs text-muted-foreground mt-2">
                          {new Date(timestamp).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={(e) => {
                        e.stopPropagation();
                        deleteNotification(notif.id, notif.type);
                      }}
                    >
                      <X className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
