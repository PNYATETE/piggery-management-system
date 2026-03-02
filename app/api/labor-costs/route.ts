import { createClient } from '@/lib/supabase/server';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const url = new URL(request.url);
    const sowId = url.searchParams.get('sow_id');
    const parityNumber = url.searchParams.get('parity_number');
    const category = url.searchParams.get('category');

    let query = supabase.from('labor_costs').select('*');

    if (sowId) query = query.eq('sow_id', sowId);
    if (parityNumber) query = query.eq('parity_number', parseInt(parityNumber));
    if (category) query = query.eq('labor_category', category);

    const { data, error } = await query.order('cost_date', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ data });
  } catch (error) {
    console.error('[v0] Labor costs GET error:', error);
    return NextResponse.json({ error: 'Failed to fetch labor costs' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    // Calculate total cost
    const totalCost = body.allocation_method === 'fixed_cost' 
      ? body.fixed_cost 
      : (body.hours || 0) * (body.hourly_rate || 0);

    const { data, error } = await supabase
      .from('labor_costs')
      .insert({
        farm_id: body.farm_id,
        sow_id: body.sow_id || null,
        parity_number: body.parity_number || null,
        labor_category: body.labor_category,
        cost_date: body.cost_date,
        hours: body.hours || null,
        hourly_rate: body.hourly_rate || null,
        fixed_cost: body.fixed_cost || null,
        total_cost: totalCost,
        allocation_method: body.allocation_method,
        description: body.description,
        created_by: user.id,
      })
      .select();

    if (error) throw error;

    return NextResponse.json({ data: data?.[0], success: true }, { status: 201 });
  } catch (error) {
    console.error('[v0] Labor costs POST error:', error);
    return NextResponse.json({ error: 'Failed to create labor cost' }, { status: 500 });
  }
}
