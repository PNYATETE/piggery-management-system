import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);
    const sowId = searchParams.get("sow_id");

    if (!sowId) {
      return NextResponse.json(
        { error: "sow_id is required" },
        { status: 400 }
      );
    }

    // Fetch parity metrics for the sow
    const { data: parityMetrics, error: metricsError } = await supabase
      .from("sow_parity_metrics")
      .select("*")
      .eq("sow_id", sowId)
      .order("parity_number", { ascending: false });

    if (metricsError) throw metricsError;

    // Fetch lifetime stats for the sow
    const { data: lifetimeStats, error: statsError } = await supabase
      .from("sow_lifetime_piglet_stats")
      .select("*")
      .eq("sow_id", sowId)
      .single();

    if (statsError && statsError.code !== "PGRST116") throw statsError;

    return NextResponse.json({
      parity_metrics: parityMetrics || [],
      lifetime_stats: lifetimeStats || null,
    });
  } catch (error) {
    console.error("[v0] Error fetching parity data:", error);
    return NextResponse.json(
      { error: "Failed to fetch parity data" },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const {
      sow_id,
      parity_number,
      farrowing_date,
      piglets_born_alive,
      stillbirths,
      piglet_deaths_pre_weaning,
      weaning_date,
      status,
    } = body;

    // Validate required fields
    if (!sow_id || parity_number === undefined) {
      return NextResponse.json(
        { error: "sow_id and parity_number are required" },
        { status: 400 }
      );
    }

    // Insert new parity record
    const { data: parityRecord, error: insertError } = await supabase
      .from("sow_parities")
      .insert({
        sow_id,
        parity_number,
        start_date: farrowing_date,
        farrowing_date,
        weaning_date,
        piglets_born_alive: piglets_born_alive || 0,
        stillbirths: stillbirths || 0,
        piglet_deaths_pre_weaning: piglet_deaths_pre_weaning || 0,
        status: status || "active",
      })
      .select()
      .single();

    if (insertError) throw insertError;

    return NextResponse.json(parityRecord, { status: 201 });
  } catch (error) {
    console.error("[v0] Error creating parity record:", error);
    return NextResponse.json(
      { error: "Failed to create parity record" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const supabase = await createClient();
    const body = await request.json();

    const {
      parity_id,
      piglets_born_alive,
      stillbirths,
      piglet_deaths_pre_weaning,
      weaning_date,
      status,
    } = body;

    if (!parity_id) {
      return NextResponse.json(
        { error: "parity_id is required" },
        { status: 400 }
      );
    }

    // Update parity record
    const { data: updatedRecord, error: updateError } = await supabase
      .from("sow_parities")
      .update({
        piglets_born_alive,
        stillbirths,
        piglet_deaths_pre_weaning,
        weaning_date,
        status,
      })
      .eq("id", parity_id)
      .select()
      .single();

    if (updateError) throw updateError;

    return NextResponse.json(updatedRecord);
  } catch (error) {
    console.error("[v0] Error updating parity record:", error);
    return NextResponse.json(
      { error: "Failed to update parity record" },
      { status: 500 }
    );
  }
}
