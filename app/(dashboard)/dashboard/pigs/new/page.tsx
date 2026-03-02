import { createClient } from "@/lib/supabase/server";
import { PigForm } from "@/components/pigs/pig-form";

export default async function NewPigPage() {
  const supabase = await createClient();

  const [{ data: breeds }, { data: pens }, { data: sows }, { data: boars }] =
    await Promise.all([
      supabase.from("breeds").select("*"),
      supabase.from("pens").select("*").eq("is_active", true),
      supabase
        .from("pigs")
        .select("id, tag_number, name")
        .eq("pig_class", "sow")
        .eq("status", "active"),
      supabase
        .from("pigs")
        .select("id, tag_number, name")
        .eq("pig_class", "boar")
        .eq("status", "active"),
    ]);

  return (
    <div className="max-w-2xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Add New Pig</h1>
        <p className="text-muted-foreground">
          Register a new pig in the system
        </p>
      </div>
      <PigForm
        breeds={breeds || []}
        pens={pens || []}
        sows={sows || []}
        boars={boars || []}
      />
    </div>
  );
}
