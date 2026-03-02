'use client';

import React, { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Bell, Check, Trash2, AlertCircle } from "lucide-react"

interface TaskNotification {
  id: string
  task_id: string
  recipient_id: string
  escalation_level: number
  notification_type: string
  message: string
  read_at?: string
  sent_at: string
  task?: {
    title: string
    priority: string
    due_date: string
    status: string
  }
}

export function TaskNotificationCenter() {
  const [notifications, setNotifications] = useState<TaskNotification[]>([])
  const [unreadCount, setUnreadCount] = useState(0)
  const [loading, setLoading] = useState(true)
  const supabase = createClient()

  useEffect(() => {
    fetchNotifications()
    // Poll for new notifications every 30 seconds
    const interval = setInterval(fetchNotifications, 30000)
    return () => clearInterval(interval)
  }, [])

  const fetchNotifications = async () => {
    const { data: { user } } = await supabase.auth.getUser()
    if (!user) return

    const { data, error } = await supabase
      .from('task_notifications')
      .select('*, task:task_id(title, priority, due_date, status)')
      .eq('recipient_id', user.id)
      .order('sent_at', { ascending: false })
      .limit(20)

    if (!error && data) {
      setNotifications(data)
      setUnreadCount(data.filter(n => !n.read_at).length)
    }
    setLoading(false)
  }

  const markAsRead = async (notificationId: string) => {
    const { error } = await supabase
      .from('task_notifications')
      .update({ read_at: new Date().toISOString() })
      .eq('id', notificationId)

    if (!error) {
      fetchNotifications()
    }
  }

  const deleteNotification = async (notificationId: string) => {
    const { error } = await supabase
      .from('task_notifications')
      .delete()
      .eq('id', notificationId)

    if (!error) {
      fetchNotifications()
    }
  }

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'escalation':
        return <AlertCircle className="h-4 w-4 text-destructive" />
      case 'due_soon':
        return <Bell className="h-4 w-4 text-accent" />
      default:
        return <Bell className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return 'bg-destructive text-destructive-foreground'
      case 'high':
        return 'bg-orange-500 text-white'
      case 'medium':
        return 'bg-yellow-500 text-white'
      default:
        return 'bg-secondary text-secondary-foreground'
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" className="relative">
          <Bell className="h-5 w-5" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center">
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <div className="px-2 py-1.5 text-sm font-semibold">
          Notifications
          {unreadCount > 0 && (
            <Badge variant="secondary" className="ml-2">
              {unreadCount} unread
            </Badge>
          )}
        </div>
        <DropdownMenuSeparator />
        
        {loading ? (
          <div className="px-2 py-4 text-center text-muted-foreground text-sm">
            Loading...
          </div>
        ) : notifications.length === 0 ? (
          <div className="px-2 py-4 text-center text-muted-foreground text-sm">
            No notifications
          </div>
        ) : (
          <div className="max-h-96 overflow-y-auto">
            {notifications.map((notif) => (
              <div
                key={notif.id}
                className={`px-2 py-2 border-b text-sm ${
                  notif.read_at ? 'opacity-60' : 'bg-muted'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-start gap-2 flex-1">
                    {getNotificationIcon(notif.notification_type)}
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">
                        {notif.task?.title || 'Task Update'}
                      </p>
                      <p className="text-muted-foreground line-clamp-2 text-xs mt-1">
                        {notif.message}
                      </p>
                      <div className="flex gap-1 mt-2">
                        {notif.task?.priority && (
                          <Badge className={`text-xs ${getPriorityColor(notif.task.priority)}`}>
                            {notif.task.priority}
                          </Badge>
                        )}
                        <span className="text-xs text-muted-foreground">
                          {new Date(notif.sent_at).toLocaleDateString()}
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="flex gap-1">
                    {!notif.read_at && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => markAsRead(notif.id)}
                        className="h-6 w-6 p-0"
                      >
                        <Check className="h-3 w-3" />
                      </Button>
                    )}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteNotification(notif.id)}
                      className="h-6 w-6 p-0"
                    >
                      <Trash2 className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
