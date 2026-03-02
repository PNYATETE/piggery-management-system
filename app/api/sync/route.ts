import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function POST(request: Request) {
  try {
    const { operations } = await request.json();
    const supabase = await createClient();

    const results: any[] = [];

    for (const op of operations || []) {
      try {
        let result;
        const { operation, table, data, id } = op;

        if (operation === 'create') {
          const { data: createdData, error } = await supabase
            .from(table)
            .insert(data);
          if (error) throw error;
          result = { success: true, data: createdData, id };
        } else if (operation === 'update') {
          const { data: updatedData, error } = await supabase
            .from(table)
            .update(data)
            .eq('id', id);
          if (error) throw error;
          result = { success: true, data: updatedData, id };
        } else if (operation === 'delete') {
          const { error } = await supabase.from(table).delete().eq('id', id);
          if (error) throw error;
          result = { success: true, id };
        }

        results.push(result);
      } catch (error) {
        results.push({ success: false, error: String(error), id: op.id });
      }
    }

    return NextResponse.json({ synced: results });
  } catch (error) {
    return NextResponse.json(
      { error: 'Sync failed', details: String(error) },
      { status: 500 }
    );
  }
}
