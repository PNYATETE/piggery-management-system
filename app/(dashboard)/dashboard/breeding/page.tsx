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
import { Plus, Heart, Calendar, CheckCircle, Clock } from "lucide-react";
import type { Pig, BreedingRecord } from "@/lib/types/database";

export default function BreedingPage() {
  const [breedingRecords, setBreedingRecords] = useState<BreedingRecord[]>([]);
  const [sows, setSows] = useState<Pig[]>([]);
  const [boars, setBoars] = useState<Pig[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    sow_id: "",
    boar_id: "",
    breeding_date: new Date().toISOString().split("T")[0],
    breeding_type: "natural",
    notes: "",
  });

  const supabase = createClient();

  const fetchData = async () => {
    setLoading(true);

    const [breedingRes, sowsRes, boarsRes] = await Promise.all([
      supabase
        .from("breeding_records")
        .select(
          `
          *,
          sow:pigs!breeding_records_sow_id_fkey(id, tag_number, name),
          boar:pigs!breeding_records_boar_id_fkey(id, tag_number, name)
        `
        )
        .order("breeding_date", { ascending: false })
        .limit(50),
      supabase
        .from("pigs")
        .select("id, tag_number, name")
        .eq("sex", "female")
        .eq("pig_class", "sow")
        .eq("status", "active"),
      supabase
        .from("pigs")
        .select("id, tag_number, name")
        .eq("sex", "male")
        .eq("pig_class", "boar")
        .eq("status", "active"),
    ]);

    if (breedingRes.data) setBreedingRecords(breedingRes.data);
    if (sowsRes.data) setSows(sowsRes.data);
    if (boarsRes.data) setBoars(boarsRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const breedingDate = new Date(formData.breeding_date);
    const expectedFarrowing = new Date(breedingDate);
    expectedFarrowing.setDate(expectedFarrowing.getDate() + 114);

    const { data: newRecord, error } = await supabase.from("breeding_records").insert({
      sow_id: formData.sow_id,
      boar_id: formData.boar_id || null,
      breeding_date: formData.breeding_date,
      breeding_type: formData.breeding_type,
      expected_farrowing_date: expectedFarrowing.toISOString().split("T")[0],
      notes: formData.notes || null,
    }).select();

    if (!error && newRecord && newRecord.length > 0) {
      // Automatically generate tasks from breeding record
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        try {
          const response = await fetch('/api/tasks/generate', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              action: 'breeding',
              breedingRecordId: newRecord[0].id,
              userId: user.id,
            }),
          });
          
          if (response.ok) {
            console.log('[v0] Tasks automatically generated from breeding record');
          }
        } catch (err) {
          console.error('[v0] Error generating tasks:', err);
        }
      }

      setDialogOpen(false);
      setFormData({
        sow_id: "",
        boar_id: "",
        breeding_date: new Date().toISOString().split("T")[0],
        breeding_type: "natural",
        notes: "",
      });
      fetchData();
    }

    setSaving(false);
  };

  const confirmPregnancy = async (id: string) => {
    await supabase
      .from("breeding_records")
      .update({ pregnancy_confirmed: true, result: "confirmed" })
      .eq("id", id);
    fetchData();
  };

  const getStatusBadge = (record: BreedingRecord) => {
    if (record.result === "farrowed") {
      return <Badge className="bg-success text-success-foreground">Farrowed</Badge>;
    }
    if (record.pregnancy_confirmed) {
      return <Badge className="bg-primary text-primary-foreground">Confirmed</Badge>;
    }
    return <Badge variant="secondary">Pending</Badge>;
  };

  const stats = {
    total: breedingRecords.length,
    pending: breedingRecords.filter((r) => !r.pregnancy_confirmed && r.result === "pending").length,
    confirmed: breedingRecords.filter((r) => r.pregnancy_confirmed).length,
    upcomingFarrowing: breedingRecords.filter((r) => {
      if (!r.expected_farrowing_date || r.result === "farrowed") return false;
      const expected = new Date(r.expected_farrowing_date);
      const now = new Date();
      const diff = (expected.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
      return diff >= 0 && diff <= 14;
    }).length,
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Breeding Records</h1>
          <p className="text-muted-foreground">
            Track breeding events and monitor pregnancy status
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Record Breeding
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Record New Breeding</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Sow *</Label>
                <Select
                  value={formData.sow_id}
                  onValueChange={(v) => setFormData({ ...formData, sow_id: v })}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select sow" />
                  </SelectTrigger>
                  <SelectContent>
                    {sows.map((sow) => (
                      <SelectItem key={sow.id} value={sow.id}>
                        {sow.tag_number} - {sow.name || "Unnamed"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Boar</Label>
                <Select
                  value={formData.boar_id}
                  onValueChange={(v) => setFormData({ ...formData, boar_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select boar (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {boars.map((boar) => (
                      <SelectItem key={boar.id} value={boar.id}>
                        {boar.tag_number} - {boar.name || "Unnamed"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Breeding Date *</Label>
                <Input
                  type="date"
                  value={formData.breeding_date}
                  onChange={(e) =>
                    setFormData({ ...formData, breeding_date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Breeding Type</Label>
                <Select
                  value={formData.breeding_type}
                  onValueChange={(v) =>
                    setFormData({ ...formData, breeding_type: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="natural">Natural</SelectItem>
                    <SelectItem value="artificial">Artificial Insemination</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Notes</Label>
                <Textarea
                  value={formData.notes}
                  onChange={(e) =>
                    setFormData({ ...formData, notes: e.target.value })
                  }
                  placeholder="Any additional notes..."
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
              <Heart className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{stats.total}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Confirmation
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold">{stats.pending}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Confirmed Pregnant
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">{stats.confirmed}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Due in 14 Days
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">{stats.upcomingFarrowing}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : breedingRecords.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No breeding records yet. Record your first breeding event.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Sow</TableHead>
                    <TableHead>Boar</TableHead>
                    <TableHead>Breeding Date</TableHead>
                    <TableHead>Expected Farrowing</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {breedingRecords.map((record) => (
                    <TableRow key={record.id}>
                      <TableCell className="font-medium">
                        {(record as any).sow?.tag_number || "-"}
                      </TableCell>
                      <TableCell>{(record as any).boar?.tag_number || "-"}</TableCell>
                      <TableCell>
                        {new Date(record.breeding_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell>
                        {record.expected_farrowing_date
                          ? new Date(record.expected_farrowing_date).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell className="capitalize">
                        {record.breeding_type || "natural"}
                      </TableCell>
                      <TableCell>{getStatusBadge(record)}</TableCell>
                      <TableCell>
                        {!record.pregnancy_confirmed &&
                          record.result === "pending" && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => confirmPregnancy(record.id)}
                            >
                              Confirm Pregnancy
                            </Button>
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
