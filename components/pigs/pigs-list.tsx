"use client";

import Link from "next/link";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { MoreHorizontal, Eye, Edit, Stethoscope, Weight, Users } from "lucide-react";
import type { Pig, Breed, Pen } from "@/lib/types/database";
import { format } from "date-fns";

interface PigsListProps {
  pigs: (Pig & { breeds?: Breed | null; pens?: Pen | null })[];
  breeds: Breed[];
  pens: Pen[];
}

const classColors: Record<string, string> = {
  sow: "bg-pink-100 text-pink-700",
  boar: "bg-blue-100 text-blue-700",
  gilt: "bg-purple-100 text-purple-700",
  piglet: "bg-amber-100 text-amber-700",
  grower: "bg-green-100 text-green-700",
  finisher: "bg-orange-100 text-orange-700",
};

const statusColors: Record<string, string> = {
  active: "bg-green-100 text-green-700",
  sold: "bg-blue-100 text-blue-700",
  deceased: "bg-gray-100 text-gray-700",
  culled: "bg-red-100 text-red-700",
  transferred: "bg-purple-100 text-purple-700",
};

export function PigsList({ pigs }: PigsListProps) {
  if (pigs.length === 0) {
    return (
      <Card>
        <CardContent className="flex flex-col items-center justify-center py-12">
          <Users className="h-12 w-12 text-muted-foreground mb-4" />
          <h3 className="text-lg font-semibold mb-2">No pigs found</h3>
          <p className="text-muted-foreground text-center mb-4">
            Get started by adding your first pig to the registry.
          </p>
          <Button asChild>
            <Link href="/dashboard/pigs/new">Add Your First Pig</Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardContent className="p-0">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Tag/Name</TableHead>
                <TableHead>Class</TableHead>
                <TableHead>Breed</TableHead>
                <TableHead>Pen</TableHead>
                <TableHead>Weight</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Age</TableHead>
                <TableHead className="w-[70px]">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {pigs.map((pig) => (
                <TableRow key={pig.id}>
                  <TableCell>
                    <div>
                      <Link
                        href={`/dashboard/pigs/${pig.id}`}
                        className="font-medium hover:underline"
                      >
                        {pig.tag_number}
                      </Link>
                      {pig.name && (
                        <p className="text-sm text-muted-foreground">
                          {pig.name}
                        </p>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={classColors[pig.pig_class] || ""}
                    >
                      {pig.pig_class}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {pig.breeds?.name || "-"}
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {pig.pens?.name || "-"}
                  </TableCell>
                  <TableCell>
                    {pig.weight_kg ? `${pig.weight_kg} kg` : "-"}
                  </TableCell>
                  <TableCell>
                    <Badge
                      variant="secondary"
                      className={statusColors[pig.status] || ""}
                    >
                      {pig.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-muted-foreground">
                    {pig.birth_date
                      ? format(new Date(pig.birth_date), "MMM d, yyyy")
                      : "-"}
                  </TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon">
                          <MoreHorizontal className="h-4 w-4" />
                          <span className="sr-only">Actions</span>
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        <DropdownMenuLabel>Actions</DropdownMenuLabel>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/pigs/${pig.id}`}>
                            <Eye className="mr-2 h-4 w-4" />
                            View Details
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link href={`/dashboard/pigs/${pig.id}/edit`}>
                            <Edit className="mr-2 h-4 w-4" />
                            Edit
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/dashboard/health/new?pig=${pig.id}`}
                          >
                            <Stethoscope className="mr-2 h-4 w-4" />
                            Add Health Record
                          </Link>
                        </DropdownMenuItem>
                        <DropdownMenuItem asChild>
                          <Link
                            href={`/dashboard/pigs/${pig.id}?action=weight`}
                          >
                            <Weight className="mr-2 h-4 w-4" />
                            Record Weight
                          </Link>
                        </DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
}
