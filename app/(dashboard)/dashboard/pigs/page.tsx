import { createClient } from "@/lib/supabase/server";
import { PigsList } from "@/components/pigs/pigs-list";
import { PigsHeader } from "@/components/pigs/pigs-header";
import { PigsFilters } from "@/components/pigs/pigs-filters";

interface PigsPageProps {
  searchParams: Promise<{
    class?: string;
    status?: string;
    pen?: string;
    search?: string;
  }>;
}

export default async function PigsPage({ searchParams }: PigsPageProps) {
  const params = await searchParams;
  const supabase = await createClient();

  // Build query with filters
  let query = supabase
    .from("pigs")
    .select("*, breeds(name), pens(name)")
    .order("created_at", { ascending: false });

  if (params.class) {
    query = query.eq("pig_class", params.class);
  }
  if (params.status) {
    query = query.eq("status", params.status);
  }
  if (params.pen) {
    query = query.eq("pen_id", params.pen);
  }
  if (params.search) {
    query = query.or(
      `tag_number.ilike.%${params.search}%,name.ilike.%${params.search}%`
    );
  }

  const [{ data: pigs }, { data: pens }, { data: breeds }] = await Promise.all([
    query,
    supabase.from("pens").select("*").eq("is_active", true),
    supabase.from("breeds").select("*"),
  ]);

  // Get stats
  const { count: totalCount } = await supabase
    .from("pigs")
    .select("*", { count: "exact", head: true });

  const { count: activeCount } = await supabase
    .from("pigs")
    .select("*", { count: "exact", head: true })
    .eq("status", "active");

  return (
    <div className="space-y-6">
      <PigsHeader 
        totalCount={totalCount || 0} 
        activeCount={activeCount || 0}
        pigs={pigs || []}
        filters={params}
      />
      <PigsFilters pens={pens || []} currentFilters={params} />
      <PigsList pigs={pigs || []} breeds={breeds || []} pens={pens || []} />
    </div>
  );
}
