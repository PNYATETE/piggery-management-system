import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";

interface PigsHeaderProps {
  totalCount: number;
  activeCount: number;
}

export function PigsHeader({ totalCount, activeCount }: PigsHeaderProps) {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Pig Registry</h1>
        <p className="text-muted-foreground">
          {activeCount} active of {totalCount} total pigs
        </p>
      </div>
      <Button asChild>
        <Link href="/dashboard/pigs/new">
          <Plus className="mr-2 h-4 w-4" />
          Add Pig
        </Link>
      </Button>
    </div>
  );
}
