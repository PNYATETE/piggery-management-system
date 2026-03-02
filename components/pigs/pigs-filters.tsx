"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import type { Pen } from "@/lib/types/database";
import { useCallback, useState } from "react";

interface PigsFiltersProps {
  pens: Pen[];
  currentFilters: {
    class?: string;
    status?: string;
    pen?: string;
    search?: string;
  };
}

const pigClasses = [
  { value: "sow", label: "Sows" },
  { value: "boar", label: "Boars" },
  { value: "gilt", label: "Gilts" },
  { value: "piglet", label: "Piglets" },
  { value: "grower", label: "Growers" },
  { value: "finisher", label: "Finishers" },
];

const pigStatuses = [
  { value: "active", label: "Active" },
  { value: "sold", label: "Sold" },
  { value: "deceased", label: "Deceased" },
  { value: "culled", label: "Culled" },
  { value: "transferred", label: "Transferred" },
];

export function PigsFilters({ pens, currentFilters }: PigsFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [searchValue, setSearchValue] = useState(currentFilters.search || "");

  const updateFilter = useCallback(
    (key: string, value: string | null) => {
      const params = new URLSearchParams(searchParams.toString());
      if (value && value !== "all") {
        params.set(key, value);
      } else {
        params.delete(key);
      }
      router.push(`/dashboard/pigs?${params.toString()}`);
    },
    [router, searchParams]
  );

  const handleSearch = () => {
    updateFilter("search", searchValue || null);
  };

  const clearFilters = () => {
    setSearchValue("");
    router.push("/dashboard/pigs");
  };

  const hasFilters =
    currentFilters.class ||
    currentFilters.status ||
    currentFilters.pen ||
    currentFilters.search;

  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
      <div className="flex flex-1 gap-2">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by tag or name..."
            value={searchValue}
            onChange={(e) => setSearchValue(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleSearch()}
            className="pl-9"
          />
        </div>
        <Button variant="secondary" onClick={handleSearch}>
          Search
        </Button>
      </div>

      <div className="flex flex-wrap gap-2">
        <Select
          value={currentFilters.class || "all"}
          onValueChange={(value) => updateFilter("class", value)}
        >
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="All Classes" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Classes</SelectItem>
            {pigClasses.map((cls) => (
              <SelectItem key={cls.value} value={cls.value}>
                {cls.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={currentFilters.status || "all"}
          onValueChange={(value) => updateFilter("status", value)}
        >
          <SelectTrigger className="w-[130px]">
            <SelectValue placeholder="All Statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            {pigStatuses.map((status) => (
              <SelectItem key={status.value} value={status.value}>
                {status.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        <Select
          value={currentFilters.pen || "all"}
          onValueChange={(value) => updateFilter("pen", value)}
        >
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder="All Pens" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Pens</SelectItem>
            {pens.map((pen) => (
              <SelectItem key={pen.id} value={pen.id}>
                {pen.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>

        {hasFilters && (
          <Button variant="ghost" size="icon" onClick={clearFilters}>
            <X className="h-4 w-4" />
            <span className="sr-only">Clear filters</span>
          </Button>
        )}
      </div>
    </div>
  );
}
