import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const sowId = searchParams.get('sow_id');
    const parityNumber = searchParams.get('parity_number');

    const supabase = await createClient();

    let query = supabase
      .from('sow_breeding_costs')
      .select('*');

    if (sowId) {
      query = query.eq('sow_id', sowId);
    }

    if (parityNumber) {
      query = query.eq('parity_number', parseInt(parityNumber));
    }

    const { data, error } = await query.order('cost_date', { ascending: false });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch (err) {
    console.error('[v0] Error fetching breeding costs:', err);
    return NextResponse.json(
      { error: 'Failed to fetch breeding costs' },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { sow_id, parity_number, cost_type, amount, cost_date, description, notes } = body;

    if (!sow_id || !parity_number || !cost_type || amount === undefined) {
      return NextResponse.json(
        { error: 'Missing required fields' },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
    }

    const { data, error } = await supabase
      .from('sow_breeding_costs')
      .insert({
        sow_id,
        parity_number,
        cost_type,
        amount,
        cost_date: cost_date || new Date().toISOString().split('T')[0],
        description,
        recorded_by: user.id,
        notes,
      })
      .select();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data: data[0] }, { status: 201 });
  } catch (err) {
    console.error('[v0] Error creating breeding cost:', err);
    return NextResponse.json(
      { error: 'Failed to create breeding cost' },
      { status: 500 }
    );
  }
}
