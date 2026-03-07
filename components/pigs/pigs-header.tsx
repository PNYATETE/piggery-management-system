"use client";

import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Plus, Download } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Pig, Breed, Pen } from "@/lib/types/database";

interface PigsHeaderProps {
  totalCount: number;
  activeCount: number;
  pigs?: (Pig & { breeds?: Breed | null; pens?: Pen | null })[];
  filters?: {
    class?: string;
    status?: string;
    pen?: string;
    search?: string;
  };
}

export function PigsHeader({ totalCount, activeCount, pigs = [], filters }: PigsHeaderProps) {
  const handleExportPDF = async () => {
    const { downloadPigsPDF } = await import("@/lib/utils/pdf-generator");
    downloadPigsPDF(pigs, filters);
  };

  const handleExportCSV = () => {
    if (pigs.length === 0) return;

    const headers = ["Tag/ID", "Name", "Class", "Breed", "Pen", "Weight (kg)", "Status", "Birth Date"];
    const rows = pigs.map((pig) => [
      pig.tag_number,
      pig.name || "",
      pig.pig_class || "",
      pig.breeds?.name || "",
      pig.pens?.name || "",
      pig.weight_kg?.toString() || "",
      pig.status,
      pig.birth_date ? new Date(pig.birth_date).toLocaleDateString() : "",
    ]);

    const csvContent = [headers, ...rows]
      .map((row) => row.map((cell) => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `pig-registry-${new Date().toISOString().split("T")[0]}.csv`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  };

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 className="text-2xl font-bold text-foreground">Pig Registry</h1>
        <p className="text-muted-foreground">
          {activeCount} active of {totalCount} total pigs
        </p>
      </div>
      <div className="flex gap-2">
        {pigs.length > 0 && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline">
                <Download className="mr-2 h-4 w-4" />
                Export
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              <DropdownMenuLabel>Export Format</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onClick={handleExportPDF}>
                Export as PDF
              </DropdownMenuItem>
              <DropdownMenuItem onClick={handleExportCSV}>
                Export as CSV
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        )}
        <Button asChild>
          <Link href="/dashboard/pigs/new">
            <Plus className="mr-2 h-4 w-4" />
            Add Pig
          </Link>
        </Button>
      </div>
    </div>
  );
}
