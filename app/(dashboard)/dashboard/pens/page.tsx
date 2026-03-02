"use client";

import React from "react"

import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
import { Plus, Home, Users, MapPin } from "lucide-react";
import type { Pen } from "@/lib/types/database";

const PEN_TYPES = [
  { value: "farrowing", label: "Farrowing" },
  { value: "nursery", label: "Nursery" },
  { value: "growing", label: "Growing" },
  { value: "finishing", label: "Finishing" },
  { value: "breeding", label: "Breeding" },
  { value: "quarantine", label: "Quarantine" },
  { value: "general", label: "General" },
];

export default function PensPage() {
  const [pens, setPens] = useState<Pen[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    pen_type: "general",
    capacity: "10",
    location: "",
  });

  const supabase = createClient();

  const fetchData = async () => {
    setLoading(true);

    const { data } = await supabase
      .from("pens")
      .select("*")
      .eq("is_active", true)
      .order("name");

    if (data) {
      const pensWithCounts = await Promise.all(
        data.map(async (pen) => {
          const { count } = await supabase
            .from("pigs")
            .select("id", { count: "exact", head: true })
            .eq("pen_id", pen.id)
            .eq("status", "active");
          return { ...pen, current_count: count || 0 };
        })
      );
      setPens(pensWithCounts);
    }

    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const { error } = await supabase.from("pens").insert({
      name: formData.name,
      pen_type: formData.pen_type,
      capacity: parseInt(formData.capacity) || 10,
      location: formData.location || null,
      is_active: true,
    });

    if (!error) {
      setDialogOpen(false);
      setFormData({
        name: "",
        pen_type: "general",
        capacity: "10",
        location: "",
      });
      fetchData();
    }

    setSaving(false);
  };

  const getTypeBadge = (type: string) => {
    const colors: Record<string, string> = {
      farrowing: "bg-primary text-primary-foreground",
      nursery: "bg-accent text-accent-foreground",
      growing: "bg-success text-success-foreground",
      finishing: "bg-chart-3 text-white",
      breeding: "bg-chart-4 text-white",
      quarantine: "bg-destructive text-destructive-foreground",
    };
    return (
      <Badge className={colors[type] || "bg-secondary text-secondary-foreground"}>
        {type.charAt(0).toUpperCase() + type.slice(1)}
      </Badge>
    );
  };

  const getOccupancyColor = (current: number, capacity: number) => {
    const percentage = (current / capacity) * 100;
    if (percentage >= 90) return "bg-destructive";
    if (percentage >= 70) return "bg-accent";
    return "bg-primary";
  };

  const totalCapacity = pens.reduce((sum, p) => sum + (p.capacity || 0), 0);
  const totalOccupied = pens.reduce((sum, p) => sum + (p.current_count || 0), 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Pens</h1>
          <p className="text-muted-foreground">
            Manage pig pens and housing locations
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Add Pen
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>Add New Pen</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Pen Name *</Label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  placeholder="e.g., Farrowing A"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Pen Type *</Label>
                <Select
                  value={formData.pen_type}
                  onValueChange={(v) =>
                    setFormData({ ...formData, pen_type: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {PEN_TYPES.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Capacity *</Label>
                <Input
                  type="number"
                  min="1"
                  value={formData.capacity}
                  onChange={(e) =>
                    setFormData({ ...formData, capacity: e.target.value })
                  }
                  placeholder="Maximum pigs"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Location</Label>
                <Input
                  value={formData.location}
                  onChange={(e) =>
                    setFormData({ ...formData, location: e.target.value })
                  }
                  placeholder="e.g., Building 1"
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
                  {saving ? "Saving..." : "Add Pen"}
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
              Total Pens
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Home className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{pens.length}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Total Capacity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-muted-foreground" />
              <span className="text-2xl font-bold">{totalCapacity}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Current Occupancy
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">{totalOccupied}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Utilization
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <span className="text-2xl font-bold">
                {totalCapacity > 0
                  ? Math.round((totalOccupied / totalCapacity) * 100)
                  : 0}
                %
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      {loading ? (
        <div className="p-8 text-center text-muted-foreground">Loading...</div>
      ) : pens.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center text-muted-foreground">
            No pens configured yet. Add your first pen.
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {pens.map((pen) => {
            const occupancy = pen.capacity
              ? Math.round(((pen.current_count || 0) / pen.capacity) * 100)
              : 0;

            return (
              <Card key={pen.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="text-lg">{pen.name}</CardTitle>
                      {pen.location && (
                        <p className="text-sm text-muted-foreground flex items-center gap-1 mt-1">
                          <MapPin className="h-3 w-3" />
                          {pen.location}
                        </p>
                      )}
                    </div>
                    {getTypeBadge(pen.pen_type || "general")}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Occupancy</span>
                      <span className="font-medium">
                        {pen.current_count || 0} / {pen.capacity}
                      </span>
                    </div>
                    <Progress
                      value={occupancy}
                      className={`h-2 ${getOccupancyColor(
                        pen.current_count || 0,
                        pen.capacity || 1
                      )}`}
                    />
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">Available</span>
                      <span className="font-medium text-success">
                        {(pen.capacity || 0) - (pen.current_count || 0)} spots
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
