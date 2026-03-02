import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, ArrowRight } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

interface HealthRecord {
  id: string;
  record_type: string;
  diagnosis: string | null;
  treatment_date: string;
  created_at: string;
  pigs?: { tag_number: string; name: string | null } | null;
}

interface RecentActivityProps {
  records: HealthRecord[];
}

const recordTypeLabels: Record<string, string> = {
  diagnosis: "Diagnosis",
  treatment: "Treatment",
  vaccination: "Vaccination",
  deworming: "Deworming",
  injury: "Injury",
  observation: "Observation",
};

const recordTypeColors: Record<string, string> = {
  diagnosis: "bg-red-100 text-red-700",
  treatment: "bg-blue-100 text-blue-700",
  vaccination: "bg-green-100 text-green-700",
  deworming: "bg-purple-100 text-purple-700",
  injury: "bg-orange-100 text-orange-700",
  observation: "bg-muted text-muted-foreground",
};

export function RecentActivity({ records }: RecentActivityProps) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5" />
          Recent Health Activity
        </CardTitle>
        <Button variant="ghost" size="sm" asChild>
          <Link href="/dashboard/health">
            View all
            <ArrowRight className="ml-1 h-4 w-4" />
          </Link>
        </Button>
      </CardHeader>
      <CardContent>
        {records.length === 0 ? (
          <div className="text-center py-8 text-muted-foreground">
            <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No recent health activity</p>
            <Button variant="link" asChild className="mt-2">
              <Link href="/dashboard/health/new">Add health record</Link>
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {records.map((record) => (
              <div
                key={record.id}
                className="flex items-center justify-between p-3 rounded-lg border bg-card"
              >
                <div className="flex items-center gap-3">
                  <Badge
                    variant="secondary"
                    className={recordTypeColors[record.record_type]}
                  >
                    {recordTypeLabels[record.record_type] || record.record_type}
                  </Badge>
                  <div>
                    <p className="font-medium">
                      {record.pigs?.name || record.pigs?.tag_number || "Unknown Pig"}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {record.diagnosis || "No diagnosis recorded"}
                    </p>
                  </div>
                </div>
                <div className="text-sm text-muted-foreground">
                  {formatDistanceToNow(new Date(record.created_at), {
                    addSuffix: true,
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
