import { createClient } from "@/lib/supabase/server";
import { NextRequest, NextResponse } from "next/server";

// GET - Fetch financial records by category
export async function GET(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const startDate = searchParams.get("startDate");
  const endDate = searchParams.get("endDate");

  try {
    let data;
    let error;

    const dateFilter = (query: any, dateColumn: string) => {
      if (startDate) query = query.gte(dateColumn, startDate);
      if (endDate) query = query.lte(dateColumn, endDate);
      return query;
    };

    switch (category) {
      case "vet":
        ({ data, error } = await dateFilter(
          supabase.from("vet_costs").select("*").order("service_date", { ascending: false }),
          "service_date"
        ));
        break;
      case "vaccine":
        ({ data, error } = await dateFilter(
          supabase.from("vaccine_costs").select("*").order("vaccine_date", { ascending: false }),
          "vaccine_date"
        ));
        break;
      case "treatment":
        ({ data, error } = await dateFilter(
          supabase.from("treatment_costs").select("*").order("treatment_date", { ascending: false }),
          "treatment_date"
        ));
        break;
      case "litter_feed":
        ({ data, error } = await dateFilter(
          supabase.from("litter_daily_feed").select("*").order("feed_date", { ascending: false }),
          "feed_date"
        ));
        break;
      case "wages":
        ({ data, error } = await dateFilter(
          supabase.from("employee_wages").select("*").order("wage_period_start", { ascending: false }),
          "wage_period_start"
        ));
        break;
      case "water":
        ({ data, error } = await dateFilter(
          supabase.from("water_expenses").select("*").order("expense_date", { ascending: false }),
          "expense_date"
        ));
        break;
      case "electricity":
        ({ data, error } = await dateFilter(
          supabase.from("electricity_expenses").select("*").order("expense_date", { ascending: false }),
          "expense_date"
        ));
        break;
      case "sanitation":
        ({ data, error } = await dateFilter(
          supabase.from("sanitation_expenses").select("*").order("expense_date", { ascending: false }),
          "expense_date"
        ));
        break;
      case "summary":
        ({ data, error } = await supabase.from("financial_costs_summary").select("*"));
        break;
      default:
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    if (error) throw error;
    return NextResponse.json({ data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// POST - Create new financial record
export async function POST(request: NextRequest) {
  const supabase = await createClient();
  const body = await request.json();
  const { category, ...recordData } = body;

  try {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    recordData.recorded_by = user.id;

    let data;
    let error;

    switch (category) {
      case "vet":
        ({ data, error } = await supabase.from("vet_costs").insert(recordData).select().single());
        break;
      case "vaccine":
        ({ data, error } = await supabase.from("vaccine_costs").insert(recordData).select().single());
        break;
      case "treatment":
        ({ data, error } = await supabase.from("treatment_costs").insert(recordData).select().single());
        break;
      case "litter_feed":
        ({ data, error } = await supabase.from("litter_daily_feed").insert(recordData).select().single());
        break;
      case "wages":
        ({ data, error } = await supabase.from("employee_wages").insert(recordData).select().single());
        break;
      case "water":
        ({ data, error } = await supabase.from("water_expenses").insert(recordData).select().single());
        break;
      case "electricity":
        ({ data, error } = await supabase.from("electricity_expenses").insert(recordData).select().single());
        break;
      case "sanitation":
        ({ data, error } = await supabase.from("sanitation_expenses").insert(recordData).select().single());
        break;
      default:
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    if (error) throw error;
    return NextResponse.json({ data });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// DELETE - Remove financial record
export async function DELETE(request: NextRequest) {
  const supabase = await createClient();
  const { searchParams } = new URL(request.url);
  const category = searchParams.get("category");
  const id = searchParams.get("id");

  if (!category || !id) {
    return NextResponse.json({ error: "Category and ID required" }, { status: 400 });
  }

  try {
    let error;

    switch (category) {
      case "vet":
        ({ error } = await supabase.from("vet_costs").delete().eq("id", id));
        break;
      case "vaccine":
        ({ error } = await supabase.from("vaccine_costs").delete().eq("id", id));
        break;
      case "treatment":
        ({ error } = await supabase.from("treatment_costs").delete().eq("id", id));
        break;
      case "litter_feed":
        ({ error } = await supabase.from("litter_daily_feed").delete().eq("id", id));
        break;
      case "wages":
        ({ error } = await supabase.from("employee_wages").delete().eq("id", id));
        break;
      case "water":
        ({ error } = await supabase.from("water_expenses").delete().eq("id", id));
        break;
      case "electricity":
        ({ error } = await supabase.from("electricity_expenses").delete().eq("id", id));
        break;
      case "sanitation":
        ({ error } = await supabase.from("sanitation_expenses").delete().eq("id", id));
        break;
      default:
        return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
