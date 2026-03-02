import { createClient } from '@/lib/supabase/server'
import type { Task, Litter, BreedingRecord, Pig } from '@/lib/types/database'

export interface TaskTemplate {
  id: string
  name: string
  description?: string
  task_type: string
  trigger_event: 'breeding_date' | 'farrowing_date' | 'weaning_date' | 'days_since_event'
  days_offset: number
  priority: 'low' | 'medium' | 'high' | 'urgent'
  assign_to_role: 'manager' | 'vet' | 'attendant' | 'owner'
  instructions?: string
}

// Default task templates for breeding cycle
export const DEFAULT_TASK_TEMPLATES: TaskTemplate[] = [
  {
    id: 'breeding-confirm',
    name: 'Breeding Confirmation',
    description: 'Confirm pregnancy via ultrasound',
    task_type: 'pregnancy_check',
    trigger_event: 'breeding_date',
    days_offset: 14,
    priority: 'high',
    assign_to_role: 'vet',
    instructions: 'Perform pregnancy check via ultrasound',
  },
  {
    id: 'farrowing-prep',
    name: 'Farrowing Pen Setup',
    description: 'Prepare farrowing pen and equipment',
    task_type: 'farrowing_prep',
    trigger_event: 'farrowing_date',
    days_offset: -3,
    priority: 'high',
    assign_to_role: 'manager',
    instructions: 'Set up heat lamp, water, fresh straw in farrowing pen',
  },
  {
    id: 'farrowing-monitor',
    name: 'Farrowing Monitoring',
    description: 'Monitor sow during farrowing',
    task_type: 'farrowing',
    trigger_event: 'farrowing_date',
    days_offset: 0,
    priority: 'urgent',
    assign_to_role: 'attendant',
    instructions: 'Monitor closely for contractions and piglet births',
  },
  {
    id: 'piglet-iron',
    name: 'Piglet Iron Injection',
    description: 'Administer iron supplement to piglets',
    task_type: 'iron_injection',
    trigger_event: 'farrowing_date',
    days_offset: 3,
    priority: 'high',
    assign_to_role: 'vet',
    instructions: 'Give 1ml iron dextran IM to each piglet',
  },
  {
    id: 'weaning-prep',
    name: 'Weaning Preparation',
    description: 'Prepare pigs for weaning',
    task_type: 'weaning',
    trigger_event: 'farrowing_date',
    days_offset: 18,
    priority: 'medium',
    assign_to_role: 'attendant',
    instructions: 'Start reducing sow feed, increase piglet starter feed',
  },
  {
    id: 'weaning-execute',
    name: 'Wean Piglets',
    description: 'Wean piglets from sow',
    task_type: 'weaning',
    trigger_event: 'farrowing_date',
    days_offset: 21,
    priority: 'high',
    assign_to_role: 'manager',
    instructions: 'Separate piglets from sow, move to nursery',
  },
  {
    id: 'post-weaning-check',
    name: 'Post-Weaning Health Check',
    description: 'Assess piglets after weaning',
    task_type: 'health_check',
    trigger_event: 'farrowing_date',
    days_offset: 24,
    priority: 'high',
    assign_to_role: 'vet',
    instructions: 'Check for signs of stress or illness post-weaning',
  },
  {
    id: 'sow-recovery',
    name: 'Sow Post-Farrowing Check',
    description: 'Monitor sow post-farrowing',
    task_type: 'health_check',
    trigger_event: 'farrowing_date',
    days_offset: 7,
    priority: 'high',
    assign_to_role: 'vet',
    instructions: 'Check for fever, mastitis, or metritis',
  },
]

/**
 * Generate tasks from a breeding record
 */
export async function generateTasksFromBreeding(
  breedingRecord: BreedingRecord,
  userId: string
) {
  const supabase = await createClient()

  // Filter templates for breeding cycle
  const templates = DEFAULT_TASK_TEMPLATES.filter(
    (t) => t.trigger_event === 'breeding_date' || t.trigger_event === 'farrowing_date'
  )

  const tasksToCreate: Omit<Task, 'id' | 'created_at' | 'updated_at'>[] = []

  for (const template of templates) {
    let dueDate: Date

    if (template.trigger_event === 'breeding_date') {
      dueDate = new Date(breedingRecord.breeding_date)
    } else if (template.trigger_event === 'farrowing_date' && breedingRecord.expected_farrowing_date) {
      dueDate = new Date(breedingRecord.expected_farrowing_date)
    } else {
      continue
    }

    dueDate.setDate(dueDate.getDate() + template.days_offset)

    tasksToCreate.push({
      title: template.name,
      description: template.instructions,
      task_type: template.task_type as any,
      pig_id: breedingRecord.sow_id,
      litter_id: null,
      pen_id: null,
      due_date: dueDate.toISOString().split('T')[0],
      priority: template.priority as any,
      status: 'pending',
      assigned_to: null,
      completed_at: null,
      completed_by: null,
      notes: template.description,
      created_by: userId,
    })
  }

  if (tasksToCreate.length === 0) return []

  const { data, error } = await supabase
    .from('tasks')
    .insert(tasksToCreate)
    .select()

  if (error) {
    console.error('[v0] Error generating tasks from breeding:', error)
    return []
  }

  return data || []
}

/**
 * Generate tasks from a litter (for post-weaning tasks)
 */
export async function generateTasksFromLitter(litter: Litter, userId: string) {
  const supabase = await createClient()

  const tasksToCreate: Omit<Task, 'id' | 'created_at' | 'updated_at'>[] = []

  if (!litter.farrowing_date) return []

  const baseDate = new Date(litter.farrowing_date)

  // Post-weaning vaccination tasks (at 3 weeks, 8 weeks)
  const vaccTemplates = [
    {
      name: 'Vaccination - 3 Weeks',
      offset: 21,
      instructions: 'Administer mycoplasma vaccine to all piglets',
    },
    {
      name: 'Vaccination - 8 Weeks',
      offset: 56,
      instructions: 'Administer PRRS and parvovirus vaccines',
    },
  ]

  for (const vTemplate of vaccTemplates) {
    const dueDate = new Date(baseDate)
    dueDate.setDate(dueDate.getDate() + vTemplate.offset)

    tasksToCreate.push({
      title: vTemplate.name,
      description: vTemplate.instructions,
      task_type: 'vaccination',
      pig_id: null,
      litter_id: litter.id,
      pen_id: litter.pen_id,
      due_date: dueDate.toISOString().split('T')[0],
      priority: 'high',
      status: 'pending',
      assigned_to: null,
      completed_at: null,
      completed_by: null,
      notes: `Vaccination for litter ${litter.litter_number}`,
      created_by: userId,
    })
  }

  if (tasksToCreate.length === 0) return []

  const { data, error } = await supabase
    .from('tasks')
    .insert(tasksToCreate)
    .select()

  if (error) {
    console.error('[v0] Error generating tasks from litter:', error)
    return []
  }

  return data || []
}

/**
 * Check for tasks that need escalation and create notifications
 */
export async function escalateOverdueTasks(userId: string) {
  const supabase = await createClient()

  const now = new Date()
  const hoursAgo12 = new Date(now.getTime() - 12 * 60 * 60 * 1000)

  // Find overdue tasks that haven't been escalated yet
  const { data: overdueTasks, error } = await supabase
    .from('tasks')
    .select('*, assignee:assigned_to(*)')
    .eq('status', 'pending')
    .lt('due_date', now.toISOString().split('T')[0])

  if (error) {
    console.error('[v0] Error fetching overdue tasks:', error)
    return
  }

  for (const task of overdueTasks || []) {
    const dueDate = new Date(task.due_date)

    // Check if more than 12 hours overdue
    if (dueDate < hoursAgo12) {
      // Update task status to overdue
      await supabase
        .from('tasks')
        .update({ status: 'overdue' })
        .eq('id', task.id)

      // Get farm manager to notify
      const { data: managers } = await supabase
        .from('profiles')
        .select('id')
        .eq('role', 'manager')
        .limit(1)

      if (managers && managers.length > 0) {
        // Create notification record
        await supabase.from('task_notifications').insert({
          task_id: task.id,
          recipient_id: managers[0].id,
          escalation_level: 1,
          notification_type: 'escalation',
          message: `Task "${task.title}" is overdue and requires attention`,
        })
      }
    }
  }
}
