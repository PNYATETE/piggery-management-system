"use client";

import React from "react"

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Plus, Wheat, Package, DollarSign, Scale } from "lucide-react";
import type { FeedType, FeedingRecord, Pen } from "@/lib/types/database";

export default function FeedingPage() {
  const [feedingRecords, setFeedingRecords] = useState<FeedingRecord[]>([]);
  const [feedTypes, setFeedTypes] = useState<FeedType[]>([]);
  const [pens, setPens] = useState<Pen[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    feed_type_id: "",
    pen_id: "",
    quantity_kg: "",
    feeding_date: new Date().toISOString().split("T")[0],
  });

  const supabase = createClient();

  const fetchData = async () => {
    setLoading(true);

    const [feedingRes, feedTypesRes, pensRes] = await Promise.all([
      supabase
        .from("feeding_records")
        .select(
          `
          *,
          feed_type:feed_types(id, name, cost_per_kg),
          pen:pens(id, name)
        `
        )
        .order("feeding_date", { ascending: false })
        .limit(100),
      supabase.from("feed_types").select("*").eq("is_active", true),
      supabase.from("pens").select("id, name").eq("is_active", true),
    ]);

    if (feedingRes.data) setFeedingRecords(feedingRes.data);
    if (feedTypesRes.data) setFeedTypes(feedTypesRes.data);
    if (pensRes.data) setPens(pensRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const { error } = await supabase.from("feeding_records").insert({
      feed_type_id: formData.feed_type_id,
      pen_id: formData.pen_id || null,
      quantity_kg: parseFloat(formData.quantity_kg),
      feeding_date: formData.feeding_date,
    });

    if (!error) {
      setDialogOpen(false);
      setFormData({
        feed_type_id: "",
        pen_id: "",
        quantity_kg: "",
        feeding_date: new Date().toISOString().split("T")[0],
      });
      fetchData();
    }

    setSaving(false);
  };

  const totalFeedUsed = feedingRecords.reduce(
    (sum, r) => sum + (r.quantity_kg || 0),
    0
  );

  const totalCost = feedingRecords.reduce((sum, r) => {
    const feedType = (r as any).feed_type;
    if (feedType?.cost_per_kg && r.quantity_kg) {
      return sum + feedType.cost_per_kg * r.quantity_kg;
    }
    return sum;
  }, 0);

  const feedByType = feedTypes.map((ft) => ({
    ...ft,
    totalUsed: feedingRecords
      .filter((r) => r.feed_type_id === ft.id)
      .reduce((sum, r) => sum + (r.quantity_kg || 0), 0),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Feeding Records</h1>
          <p className="text-muted-foreground">
            Track feed consumption across the farm
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Record Feeding
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Record Feeding</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Feed Type *</Label>
                <Select
                  value={formData.feed_type_id}
                  onValueChange={(v) =>
                    setFormData({ ...formData, feed_type_id: v })
                  }
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select feed type" />
                  </SelectTrigger>
                  <SelectContent>
                    {feedTypes.map((ft) => (
                      <SelectItem key={ft.id} value={ft.id}>
                        {ft.name} (P{ft.cost_per_kg}/kg)
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Pen</Label>
                <Select
                  value={formData.pen_id}
                  onValueChange={(v) => setFormData({ ...formData, pen_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select pen (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {pens.map((pen) => (
                      <SelectItem key={pen.id} value={pen.id}>
                        {pen.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Quantity (kg) *</Label>
                <Input
                  type="number"
                  step="0.1"
                  min="0"
                  value={formData.quantity_kg}
                  onChange={(e) =>
                    setFormData({ ...formData, quantity_kg: e.target.value })
                  }
                  placeholder="Amount in kg"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Date *</Label>
                <Input
                  type="date"
                  value={formData.feeding_date}
                  onChange={(e) =>
                    setFormData({ ...formData, feeding_date: e.target.value })
                  }
                  required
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
                  {saving ? "Saving..." : "Record Feeding"}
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
              Total Feed Used
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Scale className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">
                {totalFeedUsed.toFixed(1)} kg
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Feed Cost
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">
                P{totalCost.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Feed Types
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Package className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold">{feedTypes.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Records
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Wheat className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">{feedingRecords.length}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-1">
          <CardHeader>
            <CardTitle>Feed Usage by Type</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {feedByType.map((ft) => (
                <div key={ft.id} className="space-y-2">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium">{ft.name}</span>
                    <span className="text-muted-foreground">
                      {ft.totalUsed.toFixed(1)} kg
                    </span>
                  </div>
                  <div className="h-2 bg-secondary rounded-full overflow-hidden">
                    <div
                      className="h-full bg-primary rounded-full"
                      style={{
                        width: `${Math.min(
                          (ft.totalUsed / Math.max(totalFeedUsed, 1)) * 100,
                          100
                        )}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Recent Feeding Records</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {loading ? (
              <div className="p-8 text-center text-muted-foreground">
                Loading...
              </div>
            ) : feedingRecords.length === 0 ? (
              <div className="p-8 text-center text-muted-foreground">
                No feeding records yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Feed Type</TableHead>
                      <TableHead>Pen</TableHead>
                      <TableHead>Quantity</TableHead>
                      <TableHead>Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {feedingRecords.slice(0, 20).map((record) => {
                      const feedType = (record as any).feed_type;
                      const cost = feedType?.cost_per_kg
                        ? feedType.cost_per_kg * (record.quantity_kg || 0)
                        : 0;

                      return (
                        <TableRow key={record.id}>
                          <TableCell>
                            {new Date(record.feeding_date).toLocaleDateString()}
                          </TableCell>
                          <TableCell className="font-medium">
                            {feedType?.name || "-"}
                          </TableCell>
                          <TableCell>
                            {(record as any).pen?.name || "All"}
                          </TableCell>
                          <TableCell>{record.quantity_kg} kg</TableCell>
                          <TableCell>P{cost.toFixed(2)}</TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
