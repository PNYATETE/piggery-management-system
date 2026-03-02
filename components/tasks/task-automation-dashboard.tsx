'use client';

import React, { useEffect, useState } from "react"
import { createClient } from "@/lib/supabase/client"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle2, Clock, AlertTriangle, Zap, Loader2 } from "lucide-react"

interface Task {
  id: string
  title: string
  description?: string
  task_type: string
  due_date: string
  priority: string
  status: string
  assigned_to?: string
  pig?: { tag_number: string; name?: string }
  litter?: { litter_number: string }
}

interface TaskStats {
  pending: number
  overdue: number
  inProgress: number
  completed: number
}

export function TaskAutomationDashboard() {
  const [tasks, setTasks] = useState<Task[]>([])
  const [stats, setStats] = useState<TaskStats>({ pending: 0, overdue: 0, inProgress: 0, completed: 0 })
  const [loading, setLoading] = useState(true)
  const [autoGenerating, setAutoGenerating] = useState(false)
  const supabase = createClient()

  useEffect(() => {
    fetchTasks()
  }, [])

  const fetchTasks = async () => {
    setLoading(true)
    const { data, error } = await supabase
      .from('tasks')
      .select('*, pig:pig_id(*), litter:litter_id(*), assignee:assigned_to(*)')
      .order('due_date', { ascending: true })
      .limit(50)

    if (!error && data) {
      setTasks(data)
      calculateStats(data)
    }
    setLoading(false)
  }

  const calculateStats = (taskList: Task[]) => {
    const today = new Date().toISOString().split('T')[0]
    const newStats: TaskStats = {
      pending: 0,
      overdue: 0,
      inProgress: 0,
      completed: 0,
    }

    for (const task of taskList) {
      if (task.status === 'completed') newStats.completed++
      else if (task.status === 'in_progress') newStats.inProgress++
      else if (task.status === 'pending' && task.due_date < today) newStats.overdue++
      else if (task.status === 'pending') newStats.pending++
    }

    setStats(newStats)
  }

  const runTaskGeneration = async (action: 'breeding' | 'litter', recordId: string) => {
    setAutoGenerating(true)
    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      const response = await fetch('/api/tasks/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          breedingRecordId: action === 'breeding' ? recordId : undefined,
          litterId: action === 'litter' ? recordId : undefined,
          userId: user.id,
        }),
      })

      if (response.ok) {
        const result = await response.json()
        console.log('[v0] Task generation result:', result)
        fetchTasks()
      }
    } catch (error) {
      console.error('[v0] Task generation error:', error)
    } finally {
      setAutoGenerating(false)
    }
  }

  const triggerEscalation = async () => {
    setAutoGenerating(true)
    try {
      const response = await fetch('/api/tasks/escalate', {
        method: 'POST',
      })

      if (response.ok) {
        const result = await response.json()
        console.log('[v0] Escalation result:', result)
        fetchTasks()
      }
    } catch (error) {
      console.error('[v0] Escalation trigger error:', error)
    } finally {
      setAutoGenerating(false)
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
        return 'bg-secondary'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle2 className="h-4 w-4 text-success" />
      case 'overdue':
        return <AlertTriangle className="h-4 w-4 text-destructive" />
      case 'in_progress':
        return <Clock className="h-4 w-4 text-accent" />
      default:
        return <Clock className="h-4 w-4 text-muted-foreground" />
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Task Automation</h1>
        <p className="text-muted-foreground">
          Automatically generate tasks from breeding cycles and manage escalations
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold">{stats.pending}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Overdue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-destructive">{stats.overdue}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              In Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-accent">{stats.inProgress}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Completed
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-3xl font-bold text-success">{stats.completed}</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            Automation Controls
          </CardTitle>
          <CardDescription>
            Trigger task generation and escalation checks manually
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Alert>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                Tasks are automatically generated when breeding records are created
              </AlertDescription>
            </Alert>
            <div className="flex gap-2">
              <Button 
                onClick={triggerEscalation}
                disabled={autoGenerating}
                variant="outline"
                className="gap-2 bg-transparent"
              >
                {autoGenerating && <Loader2 className="h-4 w-4 animate-spin" />}
                Check Escalations
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="all">
        <TabsList>
          <TabsTrigger value="all">All Tasks ({tasks.length})</TabsTrigger>
          <TabsTrigger value="overdue">Overdue ({stats.overdue})</TabsTrigger>
          <TabsTrigger value="pending">Pending ({stats.pending})</TabsTrigger>
        </TabsList>

        <TabsContent value="all" className="space-y-4">
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading tasks...
            </div>
          ) : tasks.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No tasks yet. Create a breeding record to generate tasks automatically.
            </div>
          ) : (
            <div className="space-y-2">
              {tasks.map((task) => (
                <Card key={task.id} className="hover:bg-muted/50 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="flex items-start gap-3 flex-1">
                        {getStatusIcon(task.status)}
                        <div className="flex-1 min-w-0">
                          <h3 className="font-semibold text-sm truncate">{task.title}</h3>
                          <p className="text-xs text-muted-foreground mt-1">
                            Due: {new Date(task.due_date).toLocaleDateString()}
                            {task.pig && ` • Pig: ${(task.pig as any).tag_number}`}
                            {task.litter && ` • Litter: ${(task.litter as any).litter_number}`}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-2 items-center">
                        <Badge className={getPriorityColor(task.priority)}>
                          {task.priority}
                        </Badge>
                        <Badge variant="secondary" className="capitalize">
                          {task.status}
                        </Badge>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="overdue" className="space-y-4">
          {tasks.filter(t => t.status === 'overdue').length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No overdue tasks
            </div>
          ) : (
            <div className="space-y-2">
              {tasks
                .filter(t => t.status === 'overdue')
                .map((task) => (
                  <Card key={task.id} className="border-destructive bg-destructive/5">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                          <AlertTriangle className="h-4 w-4 text-destructive mt-0.5" />
                          <div className="flex-1">
                            <h3 className="font-semibold text-sm">{task.title}</h3>
                            <p className="text-xs text-muted-foreground mt-1">
                              Was due: {new Date(task.due_date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Badge className="bg-destructive text-destructive-foreground">
                          OVERDUE
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </TabsContent>

        <TabsContent value="pending" className="space-y-4">
          {tasks.filter(t => t.status === 'pending').length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              No pending tasks
            </div>
          ) : (
            <div className="space-y-2">
              {tasks
                .filter(t => t.status === 'pending')
                .map((task) => (
                  <Card key={task.id}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex items-start gap-3 flex-1">
                          <Clock className="h-4 w-4 text-muted-foreground mt-0.5" />
                          <div className="flex-1">
                            <h3 className="font-semibold text-sm">{task.title}</h3>
                            <p className="text-xs text-muted-foreground mt-1">
                              Due: {new Date(task.due_date).toLocaleDateString()}
                            </p>
                          </div>
                        </div>
                        <Badge className={getPriorityColor(task.priority)}>
                          {task.priority}
                        </Badge>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
