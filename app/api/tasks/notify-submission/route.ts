import { NextResponse } from 'next/server';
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

export async function POST(request: Request) {
  try {
    const { taskId, submittedBy } = await request.json();

    if (!taskId) {
      return NextResponse.json(
        { error: 'Task ID is required' },
        { status: 400 }
      );
    }

    // Get task details
    const { data: task, error: taskError } = await supabaseAdmin
      .from('tasks')
      .select('*, assigned:profiles!tasks_assigned_to_fkey(id, full_name)')
      .eq('id', taskId)
      .single();

    if (taskError || !task) {
      return NextResponse.json(
        { error: 'Task not found' },
        { status: 404 }
      );
    }

    // Get all managers
    const { data: managers, error: managerError } = await supabaseAdmin
      .from('profiles')
      .select('id, full_name, email')
      .in('role', ['manager', 'owner']);

    if (managerError || !managers) {
      return NextResponse.json(
        { error: 'Failed to fetch managers' },
        { status: 500 }
      );
    }

    // Send notifications to all managers
    const notifications = managers.map((manager) => ({
      user_id: manager.id,
      task_id: taskId,
      title: 'New Task Submitted for Approval',
      message: `Task "${task.title}" submitted by ${(task.assigned as any)?.full_name || 'an employee'} requires your approval.`,
      notification_type: 'task_submission',
      action_url: `/dashboard/tasks/${taskId}`,
    }));

    const { error: notificationError } = await supabaseAdmin
      .from('notifications')
      .insert(notifications);

    if (notificationError) {
      return NextResponse.json(
        { error: 'Failed to send notifications' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      success: true,
      message: `Notifications sent to ${managers.length} manager(s)`,
      notificationCount: managers.length,
    });
  } catch (error) {
    console.error('Notification error:', error);
    return NextResponse.json(
      { error: String(error) },
      { status: 500 }
    );
  }
}
