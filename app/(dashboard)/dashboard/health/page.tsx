"use client";

import React from "react"

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  Plus,
  Stethoscope,
  Syringe,
  AlertTriangle,
  Activity,
} from "lucide-react";
import type { Pig, HealthRecord, Medication } from "@/lib/types/database";

const RECORD_TYPES = [
  { value: "treatment", label: "Treatment" },
  { value: "vaccination", label: "Vaccination" },
  { value: "examination", label: "Examination" },
  { value: "deworming", label: "Deworming" },
  { value: "surgery", label: "Surgery" },
  { value: "other", label: "Other" },
];

export default function HealthRecordsPage() {
  const [healthRecords, setHealthRecords] = useState<HealthRecord[]>([]);
  const [pigs, setPigs] = useState<Pig[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    pig_id: "",
    record_type: "treatment",
    diagnosis: "",
    symptoms: "",
    medication_id: "",
    dosage_given: "",
    treatment_date: new Date().toISOString().split("T")[0],
    notes: "",
  });

  const supabase = createClient();

  const fetchData = async () => {
    setLoading(true);

    const [healthRes, pigsRes, medsRes] = await Promise.all([
      supabase
        .from("health_records")
        .select(
          `
          *,
          pig:pigs(id, tag_number, name),
          medication:medications(id, name, withdrawal_days)
        `
        )
        .order("treatment_date", { ascending: false })
        .limit(100),
      supabase
        .from("pigs")
        .select("id, tag_number, name")
        .eq("status", "active"),
      supabase.from("medications").select("*").eq("is_active", true),
    ]);

    if (healthRes.data) setHealthRecords(healthRes.data);
    if (pigsRes.data) setPigs(pigsRes.data);
    if (medsRes.data) setMedications(medsRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const selectedMed = medications.find((m) => m.id === formData.medication_id);
    let withdrawalEndDate = null;
    let isUnderWithdrawal = false;

    if (selectedMed && selectedMed.withdrawal_days > 0) {
      const treatmentDate = new Date(formData.treatment_date);
      withdrawalEndDate = new Date(treatmentDate);
      withdrawalEndDate.setDate(withdrawalEndDate.getDate() + selectedMed.withdrawal_days);
      isUnderWithdrawal = true;
    }

    const { error } = await supabase.from("health_records").insert({
      pig_id: formData.pig_id,
      record_type: formData.record_type,
      diagnosis: formData.diagnosis || null,
      symptoms: formData.symptoms || null,
      medication_id: formData.medication_id || null,
      dosage_given: formData.dosage_given ? parseFloat(formData.dosage_given) : null,
      treatment_date: formData.treatment_date,
      withdrawal_end_date: withdrawalEndDate?.toISOString().split("T")[0] || null,
      is_under_withdrawal: isUnderWithdrawal,
      notes: formData.notes || null,
    });

    if (!error) {
      setDialogOpen(false);
      setFormData({
        pig_id: "",
        record_type: "treatment",
        diagnosis: "",
        symptoms: "",
        medication_id: "",
        dosage_given: "",
        treatment_date: new Date().toISOString().split("T")[0],
        notes: "",
      });
      fetchData();
    }

    setSaving(false);
  };

  const getTypeBadge = (type: string) => {
    switch (type) {
      case "vaccination":
        return <Badge className="bg-primary text-primary-foreground">Vaccination</Badge>;
      case "treatment":
        return <Badge className="bg-accent text-accent-foreground">Treatment</Badge>;
      case "deworming":
        return <Badge className="bg-success text-success-foreground">Deworming</Badge>;
      case "surgery":
        return <Badge className="bg-destructive text-destructive-foreground">Surgery</Badge>;
      default:
        return <Badge variant="secondary">{type}</Badge>;
    }
  };

  const pigsUnderWithdrawal = healthRecords.filter((r) => {
    if (!r.withdrawal_end_date) return false;
    return new Date(r.withdrawal_end_date) > new Date();
  });

  const stats = {
    totalRecords: healthRecords.length,
    vaccinations: healthRecords.filter((r) => r.record_type === "vaccination").length,
    treatments: healthRecords.filter((r) => r.record_type === "treatment").length,
    underWithdrawal: pigsUnderWithdrawal.length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Health Records</h1>
          <p className="text-muted-foreground">
            Track medical treatments, vaccinations, and health events
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Record
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Add Health Record</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Pig *</Label>
                <Select
                  value={formData.pig_id}
                  onValueChange={(v) => setFormData({ ...formData, pig_id: v })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select pig" />
                  </SelectTrigger>
                  <SelectContent>
                    {pigs.map((pig) => (
                      <SelectItem key={pig.id} value={pig.id}>
                        {pig.tag_number} - {pig.name || "Unnamed"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Record Type *</Label>
                <Select
                  value={formData.record_type}
                  onValueChange={(v) =>
                    setFormData({ ...formData, record_type: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {RECORD_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Treatment Date *</Label>
                <Input
                  type="date"
                  value={formData.treatment_date}
                  onChange={(e) =>
                    setFormData({ ...formData, treatment_date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Symptoms</Label>
                <Input
                  value={formData.symptoms}
                  onChange={(e) =>
                    setFormData({ ...formData, symptoms: e.target.value })
                  }
                  placeholder="Observed symptoms"
                />
              </div>
              <div className="space-y-2">
                <Label>Diagnosis</Label>
                <Input
                  value={formData.diagnosis}
                  onChange={(e) =>
                    setFormData({ ...formData, diagnosis: e.target.value })
                  }
                  placeholder="Diagnosis"
                />
              </div>
              <div className="space-y-2">
                <Label>Medication</Label>
                <Select
                  value={formData.medication_id}
                  onValueChange={(v) =>
                    setFormData({ ...formData, medication_id: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select medication" />
                  </SelectTrigger>
                  <SelectContent>
                    {medications.map((med) => (
                      <SelectItem key={med.id} value={med.id}>
                        {med.name}{" "}
                        {med.withdrawal_days > 0 &&
                          `(${med.withdrawal_days} day withdrawal)`}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Dosage Given</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.dosage_given}
                  onChange={(e) =>
                    setFormData({ ...formData, dosage_given: e.target.value })
                  }
                  placeholder="Amount given"
                />
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Additional notes..."
                  rows={3}
                />
              </div>
              <div className="flex gap-3 justify-end">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" disabled={saving}>
                  {saving ? "Saving..." : "Save Record"}
                </Button>
              </div>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{stats.totalRecords}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Vaccinations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Syringe className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">{stats.vaccinations}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Treatments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Activity className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold">{stats.treatments}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Under Withdrawal
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">{stats.underWithdrawal}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {pigsUnderWithdrawal.length > 0 && (
        <Card className="border-destructive/50 bg-destructive/5">
          <CardHeader>
            <CardTitle className="text-destructive flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Withdrawal Period Active
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground mb-3">
              The following pigs are under medication withdrawal and should not be
              sold for slaughter:
            </p>
            <div className="flex flex-wrap gap-2">
              {pigsUnderWithdrawal.map((record) => (
                <Badge key={record.id} variant="outline" className="border-destructive">
                  {(record as any).pig?.tag_number} - Until{" "}
                  {new Date(record.withdrawal_end_date!).toLocaleDateString()}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : healthRecords.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No health records yet. Add your first record.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Pig</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Diagnosis</TableHead>
                    <TableHead>Medication</TableHead>
                    <TableHead>Withdrawal Ends</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {healthRecords.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell>
                        {new Date(record.treatment_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium">
                        {(record as any).pig?.tag_number || "-"}
                      </TableCell>
                      <TableCell>{getTypeBadge(record.record_type)}</TableCell>
                      <TableCell>{record.diagnosis || "-"}</TableCell>
                      <TableCell>
                        {(record as any).medication?.name || "-"}
                        {record.dosage_given && ` (${record.dosage_given})`}
                      </TableCell>
                      <TableCell>
                        {record.withdrawal_end_date ? (
                          new Date(record.withdrawal_end_date) > new Date() ? (
                            <Badge className="bg-destructive text-destructive-foreground">
                              {new Date(record.withdrawal_end_date).toLocaleDateString()}
                            </Badge>
                          ) : (
                            <span className="text-muted-foreground">Cleared</span>
                          )
                        ) : (
                          "-"
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
