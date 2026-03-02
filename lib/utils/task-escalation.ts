import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
);

export async function checkTaskApprovalEscalation(taskId: string) {
  try {
    // Get the task
    const { data: task, error: taskError } = await supabaseAdmin
      .from('tasks')
      .select('*, assigned:profiles!tasks_assigned_to_fkey(id, full_name, email)')
      .eq('id', taskId)
      .single();

    if (taskError || !task || task.status !== 'pending_approval') {
      return { success: false, message: 'Task not found or not pending approval' };
    }

    // Check if submitted more than 1 hour ago
    if (!task.submitted_at) {
      return { success: false, message: 'No submission timestamp' };
    }

    const submittedTime = new Date(task.submitted_at);
    const currentTime = new Date();
    const hoursSinceSubmission = (currentTime.getTime() - submittedTime.getTime()) / (1000 * 60 * 60);

    // First escalation: Alert manager if more than 1 hour has passed
    if (hoursSinceSubmission > 1 && !task.manager_alert_sent && task.approval_escalation_level !== 'owner') {
      const { data: managers } = await supabaseAdmin
        .from('profiles')
        .select('id, email, full_name')
        .in('role', ['manager', 'owner']);

      if (managers && managers.length > 0) {
        for (const manager of managers) {
          // Create notification
          await supabaseAdmin.from('notifications').insert({
            user_id: manager.id,
            task_id: taskId,
            title: 'Task Approval Overdue',
            message: `Task "${task.title}" submitted by ${(task.assigned as any)?.full_name || 'an employee'} is pending approval for over 1 hour. Please review and approve.`,
            notification_type: 'task_escalation',
            action_url: `/dashboard/tasks/${taskId}`,
          });

          // Create escalation record
          await supabaseAdmin.from('task_approval_escalations').insert({
            task_id: taskId,
            escalation_level: 'manager',
            escalated_to_user_id: manager.id,
            escalation_reason: 'Task pending approval for more than 1 hour',
          });
        }

        // Update task
        await supabaseAdmin
          .from('tasks')
          .update({
            manager_alert_sent: true,
            approval_escalation_level: 'manager',
          })
          .eq('id', taskId);

        return { success: true, message: 'Manager alert sent', escalation: 'manager' };
      }
    }

    // Second escalation: Alert owner if more than 2 hours have passed
    if (hoursSinceSubmission > 2 && !task.owner_alert_sent) {
      const { data: owners } = await supabaseAdmin
        .from('profiles')
        .select('id, email, full_name')
        .eq('role', 'owner');

      if (owners && owners.length > 0) {
        for (const owner of owners) {
          // Create notification
          await supabaseAdmin.from('notifications').insert({
            user_id: owner.id,
            task_id: taskId,
            title: 'Task Approval URGENT - Owner Alert',
            message: `URGENT: Task "${task.title}" submitted by ${(task.assigned as any)?.full_name || 'an employee'} is pending approval for over 2 hours. Manager has not approved. Please escalate.`,
            notification_type: 'task_escalation_urgent',
            action_url: `/dashboard/tasks/${taskId}`,
          });

          // Create escalation record
          await supabaseAdmin.from('task_approval_escalations').insert({
            task_id: taskId,
            escalation_level: 'owner',
            escalated_to_user_id: owner.id,
            escalation_reason: 'Task pending approval for more than 2 hours - manager not responding',
          });
        }

        // Update task
        await supabaseAdmin
          .from('tasks')
          .update({
            owner_alert_sent: true,
            approval_escalation_level: 'owner',
          })
          .eq('id', taskId);

        return { success: true, message: 'Owner alert sent', escalation: 'owner' };
      }
    }

    return { success: true, message: 'No escalation needed' };
  } catch (error) {
    console.error('Escalation check error:', error);
    return { success: false, error: String(error) };
  }
}

export async function checkAllPendingTaskEscalations() {
  try {
    // Get all tasks pending approval
    const { data: pendingTasks, error } = await supabaseAdmin
      .from('tasks')
      .select('id')
      .eq('status', 'pending_approval')
      .not('submitted_at', 'is', null);

    if (error || !pendingTasks) {
      return { success: false, error: 'Failed to fetch pending tasks' };
    }

    const results = [];
    for (const task of pendingTasks) {
      const result = await checkTaskApprovalEscalation(task.id);
      results.push(result);
    }

    return { success: true, results };
  } catch (error) {
    console.error('Batch escalation check error:', error);
    return { success: false, error: String(error) };
  }
}

/**
 * Check for overdue tasks and escalate to farm manager/owner
 * Used for automated breeding cycle task escalation
 */
export async function checkOverdueTaskEscalations() {
  try {
    const now = new Date();
    const today = now.toISOString().split('T')[0];

    // Get all pending/in_progress tasks that are overdue
    const { data: overdueTasks, error: fetchError } = await supabaseAdmin
      .from('tasks')
      .select('*, assignee:assigned_to(id, full_name, email, role), pig:pig_id(tag_number, name), litter:litter_id(litter_number)')
      .in('status', ['pending', 'in_progress'])
      .lt('due_date', today)
      .order('due_date', { ascending: true });

    if (fetchError || !overdueTasks) {
      console.error('[v0] Error fetching overdue tasks:', fetchError);
      return { success: false, error: 'Failed to fetch overdue tasks' };
    }

    let escalatedCount = 0;
    let notifiedCount = 0;

    for (const task of overdueTasks) {
      // Check if already escalated in the last 24 hours
      const { data: recentNotifications } = await supabaseAdmin
        .from('task_notifications')
        .select('id')
        .eq('task_id', task.id)
        .eq('notification_type', 'escalation')
        .gt('sent_at', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString());

      // Only escalate if no recent escalation
      if (!recentNotifications || recentNotifications.length === 0) {
        // Update task to overdue
        await supabaseAdmin
          .from('tasks')
          .update({ status: 'overdue' })
          .eq('id', task.id);

        escalatedCount++;

        // Get farm managers and owner
        const { data: recipients } = await supabaseAdmin
          .from('profiles')
          .select('id, email, full_name')
          .in('role', ['manager', 'owner']);

        if (recipients && recipients.length > 0) {
          const pigInfo = (task as any).pig?.tag_number ? ` (Pig: ${(task as any).pig.tag_number})` : '';
          const litterInfo = (task as any).litter?.litter_number ? ` (Litter: ${(task as any).litter.litter_number})` : '';
          
          const notifications = recipients.map((recipient) => ({
            task_id: task.id,
            recipient_id: recipient.id,
            escalation_level: 1,
            notification_type: 'escalation',
            message: `⚠️ OVERDUE: "${task.title}" was due on ${task.due_date}${pigInfo}${litterInfo}. Assigned to: ${(task as any).assignee?.full_name || 'Unassigned'}`,
          }));

          const { error: notifyError } = await supabaseAdmin
            .from('task_notifications')
            .insert(notifications);

          if (!notifyError) {
            notifiedCount += recipients.length;
          }
        }
      }
    }

    return {
      success: true,
      escalatedCount,
      notifiedCount,
      totalOverdueTasks: overdueTasks.length,
      message: `Escalated ${escalatedCount} overdue tasks and created ${notifiedCount} notifications`,
    };
  } catch (error) {
    console.error('[v0] Overdue task escalation error:', error);
    return { success: false, error: String(error) };
  }
}
