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
import { Plus, Baby, Users, Skull } from "lucide-react";
import type { Pig, Litter, Pen } from "@/lib/types/database";

export default function LittersPage() {
  const [litters, setLitters] = useState<Litter[]>([]);
  const [sows, setSows] = useState<Pig[]>([]);
  const [boars, setBoars] = useState<Pig[]>([]);
  const [pens, setPens] = useState<Pen[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    sow_id: "",
    boar_id: "",
    pen_id: "",
    farrowing_date: new Date().toISOString().split("T")[0],
    born_alive: "0",
    stillborn: "0",
    mummified: "0",
    notes: "",
  });

  const supabase = createClient();

  const generateLitterNumber = () => {
    const date = new Date();
    const year = date.getFullYear().toString().slice(-2);
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, "0");
    return `LT${year}${month}-${random}`;
  };

  const fetchData = async () => {
    setLoading(true);

    const [littersRes, sowsRes, boarsRes, pensRes] = await Promise.all([
      supabase
        .from("litters")
        .select(
          `
          *,
          sow:pigs!litters_sow_id_fkey(id, tag_number, name),
          boar:pigs!litters_boar_id_fkey(id, tag_number, name),
          pen:pens(id, name)
        `
        )
        .order("farrowing_date", { ascending: false })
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
      supabase.from("pens").select("id, name, pen_type").eq("is_active", true),
    ]);

    if (littersRes.data) setLitters(littersRes.data);
    if (sowsRes.data) setSows(sowsRes.data);
    if (boarsRes.data) setBoars(boarsRes.data);
    if (pensRes.data) setPens(pensRes.data);
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const { error } = await supabase.from("litters").insert({
      litter_number: generateLitterNumber(),
      sow_id: formData.sow_id,
      boar_id: formData.boar_id || null,
      pen_id: formData.pen_id || null,
      farrowing_date: formData.farrowing_date,
      born_alive: parseInt(formData.born_alive) || 0,
      stillborn: parseInt(formData.stillborn) || 0,
      mummified: parseInt(formData.mummified) || 0,
      status: "active",
      notes: formData.notes || null,
    });

    if (!error) {
      setDialogOpen(false);
      setFormData({
        sow_id: "",
        boar_id: "",
        pen_id: "",
        farrowing_date: new Date().toISOString().split("T")[0],
        born_alive: "0",
        stillborn: "0",
        mummified: "0",
        notes: "",
      });
      fetchData();
    }

    setSaving(false);
  };

  const recordWeaning = async (litter: Litter) => {
    const weanedCount = prompt("Enter number of piglets weaned:", String(litter.born_alive || 0));
    if (weanedCount === null) return;
    
    await supabase
      .from("litters")
      .update({
        weaned_count: parseInt(weanedCount) || 0,
        weaning_date: new Date().toISOString().split("T")[0],
        status: "weaned",
      })
      .eq("id", litter.id);
    fetchData();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-primary text-primary-foreground">Active</Badge>;
      case "weaned":
        return <Badge className="bg-success text-success-foreground">Weaned</Badge>;
      default:
        return <Badge variant="secondary">{status}</Badge>;
    }
  };

  const totalBornAlive = litters.reduce((sum, l) => sum + (l.born_alive || 0), 0);
  const totalStillborn = litters.reduce((sum, l) => sum + (l.stillborn || 0), 0);
  const totalWeaned = litters.reduce((sum, l) => sum + (l.weaned_count || 0), 0);
  const activeLitters = litters.filter((l) => l.status === "active").length;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Litters</h1>
          <p className="text-muted-foreground">
            Track litters from farrowing through weaning
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Record Farrowing
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Record New Farrowing</DialogTitle>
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
                <Label>Farrowing Pen</Label>
                <Select
                  value={formData.pen_id}
                  onValueChange={(v) => setFormData({ ...formData, pen_id: v })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select pen" />
                  </SelectTrigger>
                  <SelectContent>
                    {pens
                      .filter((p) => p.pen_type === "farrowing")
                      .map((pen) => (
                        <SelectItem key={pen.id} value={pen.id}>
                          {pen.name}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Farrowing Date *</Label>
                <Input
                  type="date"
                  value={formData.farrowing_date}
                  onChange={(e) =>
                    setFormData({ ...formData, farrowing_date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <div className="space-y-2">
                  <Label>Born Alive</Label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.born_alive}
                    onChange={(e) =>
                      setFormData({ ...formData, born_alive: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Stillborn</Label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.stillborn}
                    onChange={(e) =>
                      setFormData({ ...formData, stillborn: e.target.value })
                    }
                  />
                </div>
                <div className="space-y-2">
                  <Label>Mummified</Label>
                  <Input
                    type="number"
                    min="0"
                    value={formData.mummified}
                    onChange={(e) =>
                      setFormData({ ...formData, mummified: e.target.value })
                    }
                  />
                </div>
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
              Active Litters
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Baby className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{activeLitters}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Born Alive
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">{totalBornAlive}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Weaned
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Baby className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold">{totalWeaned}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Stillborn
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Skull className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">{totalStillborn}</span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : litters.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No litters recorded yet. Record your first farrowing event.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Litter #</TableHead>
                    <TableHead>Sow</TableHead>
                    <TableHead>Farrowing Date</TableHead>
                    <TableHead>Born Alive</TableHead>
                    <TableHead>Stillborn</TableHead>
                    <TableHead>Weaned</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {litters.map((litter) => (
                    <TableRow key={litter.id}>
                      <TableCell className="font-medium">
                        {litter.litter_number}
                      </TableCell>
                      <TableCell>
                        {(litter as any).sow?.tag_number || "-"}
                      </TableCell>
                      <TableCell>
                        {litter.farrowing_date
                          ? new Date(litter.farrowing_date).toLocaleDateString()
                          : "-"}
                      </TableCell>
                      <TableCell>{litter.born_alive || 0}</TableCell>
                      <TableCell>{litter.stillborn || 0}</TableCell>
                      <TableCell>{litter.weaned_count || "-"}</TableCell>
                      <TableCell>{getStatusBadge(litter.status || "active")}</TableCell>
                      <TableCell>
                        {litter.status === "active" && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => recordWeaning(litter)}
                          >
                            Record Weaning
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
