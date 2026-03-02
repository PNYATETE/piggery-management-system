import { NextResponse } from 'next/server';
import { checkAllPendingTaskEscalations, checkOverdueTaskEscalations } from '@/lib/utils/task-escalation';

export async function POST(request: Request) {
  try {
    const approvalResult = await checkAllPendingTaskEscalations();
    const overdueResult = await checkOverdueTaskEscalations();
    
    return NextResponse.json({
      success: true,
      approval: approvalResult,
      overdue: overdueResult,
    });
  } catch (error) {
    console.error('Escalation route error:', error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}

// Can be called periodically by a cron job
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get('authorization');
    
    // Basic protection - require authorization header
    if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
      return NextResponse.json(
        { error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const approvalResult = await checkAllPendingTaskEscalations();
    const overdueResult = await checkOverdueTaskEscalations();
    
    return NextResponse.json({
      success: true,
      approval: approvalResult,
      overdue: overdueResult,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error('Escalation cron error:', error);
    return NextResponse.json(
      { success: false, error: String(error) },
      { status: 500 }
    );
  }
}
