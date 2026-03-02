import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET - Fetch feed schedule, feed types, or calculate costs
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const type = searchParams.get("type") || "schedule";
    const litterId = searchParams.get("litter_id");
    const pigAge = searchParams.get("pig_age");

    if (type === "schedule") {
      // Get full feed schedule
      const { data, error } = await supabase
        .from("feed_schedule")
        .select("*")
        .order("week_start", { ascending: true });

      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (type === "feed_types") {
      // Get feed types with prices
      const { data, error } = await supabase
        .from("feed_types")
        .select("*")
        .order("feed_name", { ascending: true });

      if (error) throw error;
      return NextResponse.json({ data });
    }

    if (type === "litter_cost" && litterId) {
      // Get calculated daily feed cost for a litter
      const { data, error } = await supabase
        .from("litter_daily_feed_cost")
        .select("*")
        .eq("litter_id", litterId)
        .single();

      if (error && error.code !== "PGRST116") throw error;
      return NextResponse.json({ data });
    }

    if (type === "pig_cost" && pigAge) {
      // Get feed cost for a pig at specific age
      const { data, error } = await supabase
        .from("pig_daily_feed_cost")
        .select("*")
        .eq("age_weeks", parseInt(pigAge))
        .single();

      if (error && error.code !== "PGRST116") throw error;
      return NextResponse.json({ data });
    }

    return NextResponse.json({ error: "Invalid request type" }, { status: 400 });
  } catch (error: any) {
    console.error("Feed schedule fetch error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch feed schedule" },
      { status: 500 }
    );
  }
}

// POST - Record daily feed for a litter
export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const {
      litter_id,
      feed_date,
      feed_type,
      quantity_kg,
      cost_per_kg,
      piglet_count,
      notes,
    } = body;

    // Calculate total cost
    const total_cost = quantity_kg * cost_per_kg;

    const { data, error } = await supabase
      .from("litter_daily_feed")
      .insert({
        litter_id,
        feed_date: feed_date || new Date().toISOString().split("T")[0],
        feed_type,
        quantity_kg,
        cost_per_kg,
        total_cost,
        piglet_count,
        notes,
        recorded_by: user.id,
      })
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data, message: "Feed record added successfully" });
  } catch (error: any) {
    console.error("Feed record create error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create feed record" },
      { status: 500 }
    );
  }
}

// PUT - Update feed type prices
export async function PUT(request: NextRequest) {
  try {
    const supabase = await createClient();
    const body = await request.json();
    const { data: { user } } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    // Check if user is owner
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    if (profile?.role !== "owner") {
      return NextResponse.json({ error: "Only owners can update feed prices" }, { status: 403 });
    }

    const { feed_type, price_per_kg } = body;

    const { data, error } = await supabase
      .from("feed_types")
      .update({ 
        price_per_kg,
        updated_at: new Date().toISOString()
      })
      .eq("feed_type", feed_type)
      .select()
      .single();

    if (error) throw error;

    return NextResponse.json({ data, message: "Feed price updated successfully" });
  } catch (error: any) {
    console.error("Feed price update error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to update feed price" },
      { status: 500 }
    );
  }
}
