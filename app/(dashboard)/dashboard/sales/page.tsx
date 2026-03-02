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
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Plus,
  DollarSign,
  TrendingUp,
  AlertTriangle,
  Users,
} from "lucide-react";
import type { Pig, Sale } from "@/lib/types/database";

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([]);
  const [pigs, setPigs] = useState<Pig[]>([]);
  const [pigsUnderWithdrawal, setPigsUnderWithdrawal] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [selectedPigWarning, setSelectedPigWarning] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    pig_id: "",
    sale_date: new Date().toISOString().split("T")[0],
    sale_type: "slaughter",
    buyer_name: "",
    buyer_phone: "",
    weight_at_sale: "",
    price_per_kg: "",
    total_price: "",
    payment_status: "paid",
    notes: "",
  });

  const supabase = createClient();

  const fetchData = async () => {
    setLoading(true);

    const [salesRes, pigsRes, withdrawalRes] = await Promise.all([
      supabase
        .from("sales")
        .select(
          `
          *,
          pig:pigs(id, tag_number, name, pig_class)
        `
        )
        .order("sale_date", { ascending: false })
        .limit(100),
      supabase
        .from("pigs")
        .select("id, tag_number, name, pig_class, weight_kg")
        .eq("status", "active"),
      supabase
        .from("health_records")
        .select("pig_id, withdrawal_end_date")
        .gt("withdrawal_end_date", new Date().toISOString().split("T")[0]),
    ]);

    if (salesRes.data) setSales(salesRes.data);
    if (pigsRes.data) setPigs(pigsRes.data);
    if (withdrawalRes.data) {
      setPigsUnderWithdrawal(withdrawalRes.data.map((r) => r.pig_id));
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (formData.pig_id && pigsUnderWithdrawal.includes(formData.pig_id)) {
      setSelectedPigWarning(
        "This pig is currently under medication withdrawal and should not be sold for slaughter!"
      );
    } else {
      setSelectedPigWarning(null);
    }
  }, [formData.pig_id, pigsUnderWithdrawal]);

  useEffect(() => {
    if (formData.weight_at_sale && formData.price_per_kg) {
      const total =
        parseFloat(formData.weight_at_sale) * parseFloat(formData.price_per_kg);
      setFormData((prev) => ({ ...prev, total_price: total.toFixed(2) }));
    }
  }, [formData.weight_at_sale, formData.price_per_kg]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);

    const { error } = await supabase.from("sales").insert({
      pig_id: formData.pig_id,
      sale_date: formData.sale_date,
      sale_type: formData.sale_type,
      buyer_name: formData.buyer_name || null,
      buyer_phone: formData.buyer_phone || null,
      weight_at_sale: formData.weight_at_sale
        ? parseFloat(formData.weight_at_sale)
        : null,
      price_per_kg: formData.price_per_kg
        ? parseFloat(formData.price_per_kg)
        : null,
      total_price: parseFloat(formData.total_price),
      payment_status: formData.payment_status,
      notes: formData.notes || null,
    });

    if (!error) {
      await supabase
        .from("pigs")
        .update({ status: "sold" })
        .eq("id", formData.pig_id);

      setDialogOpen(false);
      setFormData({
        pig_id: "",
        sale_date: new Date().toISOString().split("T")[0],
        sale_type: "slaughter",
        buyer_name: "",
        buyer_phone: "",
        weight_at_sale: "",
        price_per_kg: "",
        total_price: "",
        payment_status: "paid",
        notes: "",
      });
      fetchData();
    }

    setSaving(false);
  };

  const getPaymentBadge = (status: string) => {
    switch (status) {
      case "paid":
        return <Badge className="bg-success text-success-foreground">Paid</Badge>;
      case "pending":
        return <Badge className="bg-accent text-accent-foreground">Pending</Badge>;
      case "partial":
        return <Badge variant="secondary">Partial</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  const totalRevenue = sales.reduce((sum, s) => sum + (s.total_price || 0), 0);
  const pendingPayments = sales.filter((s) => s.payment_status !== "paid");
  const pendingAmount = pendingPayments.reduce(
    (sum, s) => sum + (s.total_price || 0),
    0
  );
  const totalSold = sales.length;
  const avgPrice =
    totalSold > 0
      ? sales.reduce((sum, s) => sum + (s.price_per_kg || 0), 0) / totalSold
      : 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-foreground">Sales</h1>
          <p className="text-muted-foreground">
            Track pig sales and revenue
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="h-4 w-4 mr-2" />
              Record Sale
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Record New Sale</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label>Pig *</Label>
                <Select
                  value={formData.pig_id}
                  onValueChange={(v) => {
                    const pig = pigs.find((p) => p.id === v);
                    setFormData({
                      ...formData,
                      pig_id: v,
                      weight_at_sale: pig?.weight_kg?.toString() || "",
                    });
                  }}
                  required
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select pig" />
                  </SelectTrigger>
                  <SelectContent>
                    {pigs.map((pig) => (
                      <SelectItem key={pig.id} value={pig.id}>
                        {pig.tag_number} - {pig.name || pig.pig_class}{" "}
                        {pigsUnderWithdrawal.includes(pig.id) && "(Withdrawal!)"}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {selectedPigWarning && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{selectedPigWarning}</AlertDescription>
                </Alert>
              )}

              <div className="space-y-2">
                <Label>Sale Date *</Label>
                <Input
                  type="date"
                  value={formData.sale_date}
                  onChange={(e) =>
                    setFormData({ ...formData, sale_date: e.target.value })
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Sale Type</Label>
                <Select
                  value={formData.sale_type}
                  onValueChange={(v) =>
                    setFormData({ ...formData, sale_type: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="slaughter">For Slaughter</SelectItem>
                    <SelectItem value="breeding">Breeding Stock</SelectItem>
                    <SelectItem value="piglet">Piglet Sale</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Buyer Name</Label>
                  <Input
                    value={formData.buyer_name}
                    onChange={(e) =>
                      setFormData({ ...formData, buyer_name: e.target.value })
                    }
                    placeholder="Buyer name"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Buyer Phone</Label>
                  <Input
                    value={formData.buyer_phone}
                    onChange={(e) =>
                      setFormData({ ...formData, buyer_phone: e.target.value })
                    }
                    placeholder="Phone number"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-2">
                  <Label>Weight (kg)</Label>
                  <Input
                    type="number"
                    step="0.1"
                    value={formData.weight_at_sale}
                    onChange={(e) =>
                      setFormData({ ...formData, weight_at_sale: e.target.value })
                    }
                    placeholder="Weight at sale"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Price/kg</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={formData.price_per_kg}
                    onChange={(e) =>
                      setFormData({ ...formData, price_per_kg: e.target.value })
                    }
                    placeholder="Price per kg"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label>Total Price *</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={formData.total_price}
                  onChange={(e) =>
                    setFormData({ ...formData, total_price: e.target.value })
                  }
                  placeholder="Total sale price"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Payment Status</Label>
                <Select
                  value={formData.payment_status}
                  onValueChange={(v) =>
                    setFormData({ ...formData, payment_status: v })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="paid">Paid</SelectItem>
                    <SelectItem value="pending">Pending</SelectItem>
                    <SelectItem value="partial">Partial</SelectItem>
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
                  {saving ? "Saving..." : "Record Sale"}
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
              Total Revenue
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <DollarSign className="h-5 w-5 text-success" />
              <span className="text-2xl font-bold">
                P{totalRevenue.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pigs Sold
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <Users className="h-5 w-5 text-primary" />
              <span className="text-2xl font-bold">{totalSold}</span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Avg Price/kg
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-accent" />
              <span className="text-2xl font-bold">
                P{avgPrice.toFixed(2)}
              </span>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Pending Payments
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-5 w-5 text-destructive" />
              <span className="text-2xl font-bold">
                P{pendingAmount.toLocaleString()}
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : sales.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No sales recorded yet. Record your first sale.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Pig</TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Buyer</TableHead>
                    <TableHead>Weight</TableHead>
                    <TableHead>Price/kg</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Payment</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell>
                        {new Date(sale.sale_date).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium">
                        {(sale as any).pig?.tag_number || "-"}
                      </TableCell>
                      <TableCell className="capitalize">
                        {sale.sale_type?.replace("_", " ")}
                      </TableCell>
                      <TableCell>{sale.buyer_name || "-"}</TableCell>
                      <TableCell>
                        {sale.weight_at_sale ? `${sale.weight_at_sale}kg` : "-"}
                      </TableCell>
                      <TableCell>
                        {sale.price_per_kg ? `P${sale.price_per_kg}` : "-"}
                      </TableCell>
                      <TableCell className="font-medium">
                        P{(sale.total_price || 0).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        {getPaymentBadge(sale.payment_status || "pending")}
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
