import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { generateTasksFromBreeding, generateTasksFromLitter, DEFAULT_TASK_TEMPLATES } from '@/lib/utils/task-generation';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { action, breedingRecordId, litterId, userId } = body;

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID required' },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    if (action === 'breeding') {
      if (!breedingRecordId) {
        return NextResponse.json(
          { error: 'Breeding record ID required' },
          { status: 400 }
        );
      }

      // Get breeding record
      const { data: breedingRecord, error: fetchError } = await supabase
        .from('breeding_records')
        .select('*')
        .eq('id', breedingRecordId)
        .single();

      if (fetchError || !breedingRecord) {
        return NextResponse.json(
          { error: 'Breeding record not found' },
          { status: 404 }
        );
      }

      const tasks = await generateTasksFromBreeding(breedingRecord, userId);
      return NextResponse.json({
        success: true,
        message: `Generated ${tasks.length} tasks from breeding record`,
        tasks,
      });
    }

    if (action === 'litter') {
      if (!litterId) {
        return NextResponse.json(
          { error: 'Litter ID required' },
          { status: 400 }
        );
      }

      // Get litter
      const { data: litter, error: fetchError } = await supabase
        .from('litters')
        .select('*')
        .eq('id', litterId)
        .single();

      if (fetchError || !litter) {
        return NextResponse.json(
          { error: 'Litter not found' },
          { status: 404 }
        );
      }

      const tasks = await generateTasksFromLitter(litter, userId);
      return NextResponse.json({
        success: true,
        message: `Generated ${tasks.length} tasks from litter`,
        tasks,
      });
    }

    if (action === 'get-templates') {
      return NextResponse.json({
        success: true,
        templates: DEFAULT_TASK_TEMPLATES,
      });
    }

    return NextResponse.json(
      { error: 'Invalid action' },
      { status: 400 }
    );
  } catch (error) {
    console.error('[v0] Task generation error:', error);
    return NextResponse.json(
      { error: 'Internal server error', details: String(error) },
      { status: 500 }
    );
  }
}
