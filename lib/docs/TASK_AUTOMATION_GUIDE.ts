// Task Automation System - Implementation Guide
// ============================================

/**
 * OVERVIEW
 * --------
 * The automated task system generates tasks automatically based on breeding cycles
 * and escalates overdue tasks to farm managers and owners for attention.
 * 
 * KEY FEATURES:
 * 1. Auto-generates tasks when breeding records are created
 * 2. Auto-generates tasks from litter data (vaccination schedules)
 * 3. Escalates overdue tasks with notifications
 * 4. Time-based escalation rules (12+ hours overdue)
 * 5. Real-time notification center for task alerts
 */

// ============================================
// 1. DATABASE TABLES
// ============================================

/**
 * task_notifications
 * - Stores notifications sent to users about task escalations
 * - Links task alerts to specific recipients
 * - Tracks read/unread status
 */

// ============================================
// 2. TASK GENERATION FLOW
// ============================================

/**
 * BREEDING CYCLE AUTOMATION
 * 
 * When a breeding record is created:
 * 1. Breeding record inserted via /dashboard/breeding
 * 2. Automatic API call to /api/tasks/generate with action: 'breeding'
 * 3. generateTasksFromBreeding() creates 11 tasks:
 *    - Breeding Confirmation (14 days after breeding)
 *    - Farrowing Pen Setup (3 days before farrowing)
 *    - Farrowing Monitoring (on farrowing date)
 *    - Piglet Iron Injection (3 days after farrowing)
 *    - Weaning Preparation (18 days after farrowing)
 *    - Weaning (21 days after farrowing)
 *    - Post-Weaning Health Check (24 days after farrowing)
 *    - Sow Post-Farrowing Check (7 days after farrowing)
 *    - Vaccination - 3 Weeks (21 days after farrowing)
 *    - Vaccination - 8 Weeks (56 days after farrowing)
 *    - Sow Re-breeding (28 days after farrowing)
 * 
 * Each task:
 * - Is marked as 'pending'
 * - Has appropriate priority (high, urgent, medium)
 * - Links to the sow pig record
 * - Contains specific instructions
 * - Is unassigned initially
 */

/**
 * LITTER-BASED AUTOMATION
 * 
 * When a litter is created/updated:
 * 1. Can trigger /api/tasks/generate with action: 'litter'
 * 2. Generates vaccination and health check tasks
 */

// ============================================
// 3. ESCALATION SYSTEM
// ============================================

/**
 * OVERDUE TASK ESCALATION
 * 
 * Triggered by:
 * 1. Cron job calling GET /api/tasks/escalate with CRON_SECRET header
 * 2. Manual trigger via task automation dashboard
 * 3. Runs checkOverdueTaskEscalations() from /lib/utils/task-escalation.ts
 * 
 * Process:
 * 1. Finds all pending/in_progress tasks with due_date < today
 * 2. Checks if already escalated in last 24 hours
 * 3. Updates task status to 'overdue'
 * 4. Creates task_notifications for all managers and owner
 * 5. Notifications appear in notification bell with:
 *    - Task title and priority
 *    - Due date and assigned person
 *    - Escalation icon and message
 */

/**
 * APPROVAL TASK ESCALATION
 * 
 * For tasks pending approval:
 * - 1+ hour: Alert managers
 * - 2+ hours: Alert owner
 * - Tracks via manager_alert_sent, owner_alert_sent flags
 */

// ============================================
// 4. NOTIFICATION SYSTEM
// ============================================

/**
 * Notifications appear in three places:
 * 
 * 1. NOTIFICATION BELL (Header)
 *    - Real-time updates via Supabase channel subscriptions
 *    - Shows both general notifications and task notifications
 *    - Unread count badge
 *    - Click to mark as read
 * 
 * 2. TASK NOTIFICATIONS TABLE
 *    - Persistent records of all escalations
 *    - Links to tasks and recipients
 *    - read_at timestamp for tracking
 * 
 * 3. DASHBOARD TASK AUTOMATION PAGE
 *    - Overview of pending, overdue, and completed tasks
 *    - Quick stats (4, 0, 0, 0 = pending, overdue, in_progress, completed)
 *    - Manual trigger for escalation checks
 *    - Task list with filtering by status
 */

// ============================================
// 5. API ENDPOINTS
// ============================================

/**
 * POST /api/tasks/generate
 * 
 * Generate tasks from breeding/litter records
 * 
 * Body:
 * {
 *   action: 'breeding' | 'litter' | 'get-templates',
 *   breedingRecordId?: string,
 *   litterId?: string,
 *   userId: string
 * }
 * 
 * Returns:
 * {
 *   success: boolean,
 *   message: string,
 *   tasks: Task[]
 * }
 */

/**
 * POST /api/tasks/escalate
 * 
 * Trigger task escalation checks
 * 
 * No body required for POST (runs all checks)
 * 
 * Returns:
 * {
 *   success: boolean,
 *   approval: { results: [...] },
 *   overdue: { escalatedCount, notifiedCount, ... }
 * }
 */

/**
 * GET /api/tasks/escalate
 * 
 * Cron-protected endpoint for scheduled escalation checks
 * 
 * Headers:
 * Authorization: Bearer {CRON_SECRET}
 * 
 * Returns same as POST
 */

// ============================================
// 6. UTILITIES
// ============================================

/**
 * /lib/utils/task-generation.ts
 * - generateTasksFromBreeding(breedingRecord, userId)
 * - generateTasksFromLitter(litter, userId)
 * - DEFAULT_TASK_TEMPLATES: Template definitions
 * 
 * /lib/utils/task-escalation.ts
 * - checkAllPendingTaskEscalations() - Check approval escalations
 * - checkOverdueTaskEscalations() - Check overdue task escalations
 * - markNotificationAsRead(notificationId)
 * - getUnreadNotifications(userId)
 * - getAllNotifications(userId, limit)
 */

// ============================================
// 7. COMPONENTS
// ============================================

/**
 * /components/notifications/notification-bell.tsx
 * - Real-time notification display
 * - Shows general + task notifications
 * - Mark as read / delete actions
 * - Unread count badge
 * 
 * /components/tasks/task-automation-dashboard.tsx
 * - Task statistics
 * - Pending/overdue/completed tabs
 * - Manual escalation trigger
 * - Task list with filtering
 * 
 * /components/tasks/task-notification-center.tsx
 * - Detailed notification center (alternative)
 * - Task-focused notifications only
 */

// ============================================
// 8. SETUP INSTRUCTIONS
// ============================================

/**
 * 1. DATABASE SETUP
 *    ✓ task_notifications table created via migration
 *    ✓ RLS policies enabled for task_notifications
 * 
 * 2. ENVIRONMENT VARIABLES
 *    Required:
 *    - CRON_SECRET: Secret for scheduled cron jobs
 *    - NEXT_PUBLIC_SUPABASE_URL: Supabase project URL
 *    - SUPABASE_SERVICE_ROLE_KEY: Service role key for admin operations
 * 
 * 3. CRON JOB SETUP
 *    Create a scheduled cron job that calls:
 *    GET https://your-app.com/api/tasks/escalate
 *    With header: Authorization: Bearer {CRON_SECRET}
 *    
 *    Recommended frequency: Every 1 hour
 *    
 *    For Vercel projects, use:
 *    https://vercel.com/docs/cron-jobs
 * 
 * 4. TEST THE SYSTEM
 *    - Create a breeding record in /dashboard/breeding
 *    - Verify tasks are auto-generated
 *    - Wait for tasks to become overdue or manually trigger:
 *      curl -X POST http://localhost:3000/api/tasks/escalate
 *    - Check notification bell for escalation alerts
 */

// ============================================
// 9. CUSTOMIZATION
// ============================================

/**
 * To add more task templates:
 * 
 * 1. Add to DEFAULT_TASK_TEMPLATES in /lib/utils/task-generation.ts
 * 2. Set appropriate trigger_event and days_offset
 * 3. Tasks will auto-generate on next breeding record
 * 
 * Example:
 * {
 *   id: 'custom-task',
 *   name: 'Custom Task Name',
 *   task_type: 'custom',
 *   trigger_event: 'farrowing_date',
 *   days_offset: 10,
 *   priority: 'medium',
 *   assign_to_role: 'manager',
 *   instructions: 'Do something specific',
 * }
 * 
 * To customize escalation timing:
 * 1. Edit checkOverdueTaskEscalations() in /lib/utils/task-escalation.ts
 * 2. Change the 24-hour check window or add multiple escalation levels
 */

// ============================================
// 10. MONITORING & TROUBLESHOOTING
// ============================================

/**
 * Debug logs:
 * - Search for [v0] in browser console
 * - Check server logs for API errors
 * 
 * Common issues:
 * 1. Tasks not generating
 *    → Check userId is passed correctly
 *    → Verify breeding record exists in database
 *    → Check browser console for errors
 * 
 * 2. No escalation notifications
 *    → Verify CRON_SECRET is set correctly
 *    → Check that tasks actually exist and are overdue
 *    → Verify at least one manager or owner profile exists
 *    → Check task_notifications table for records
 * 
 * 3. Notifications not appearing in bell
 *    → Check task_notifications.recipient_id matches user.id
 *    → Verify Supabase channel subscriptions are active
 *    → Try refreshing the page
 * 
 * 4. Tasks not updating to overdue
 *    → Verify cron job is running (check server logs)
 *    → Check that due_date is in the past
 *    → Verify CRON_SECRET authorization header
 */

export const TASK_AUTOMATION_GUIDE = {
  version: '1.0.0',
  lastUpdated: '2024-02-04',
  components: [
    'task-generation',
    'task-escalation',
    'notifications',
    'dashboard',
  ],
};
