"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { 
  Plus, Trash2, Loader2, Stethoscope, Syringe, Pill, Wheat,
  Users, Droplets, Zap, SprayCanIcon, AlertCircle, CheckCircle,
  DollarSign, Calendar, TrendingUp, ShieldAlert
} from "lucide-react";
import type { UserRole } from "@/lib/types/database";
import { FeedScheduleManager } from "@/components/financial/feed-schedule-manager";

type CategoryType = "vet" | "vaccine" | "treatment" | "litter_feed" | "wages" | "water" | "electricity" | "sanitation";

interface FinancialSummary {
  cost_category: string;
  record_count: number;
  total_amount: number;
  earliest_date: string;
  latest_date: string;
}

export default function FinancialRecordsPage() {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState<CategoryType>("vet");
  const [records, setRecords] = useState<any[]>([]);
  const [summary, setSummary] = useState<FinancialSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [pigs, setPigs] = useState<any[]>([]);
  const [litters, setLitters] = useState<any[]>([]);
  const [userRole, setUserRole] = useState<UserRole | null>(null);
  const [checkingAccess, setCheckingAccess] = useState(true);

  // Form states for each category
  const [formData, setFormData] = useState<any>({});

  // Check user access - owner only
  useEffect(() => {
    const checkAccess = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setCheckingAccess(false);
          return;
        }

        const { data: profile } = await supabase
          .from("profiles")
          .select("role")
          .eq("id", user.id)
          .single();

        setUserRole(profile?.role as UserRole);
        setCheckingAccess(false);

        // Only load data if user is owner
        if (profile?.role === "owner") {
          fetchRecords(activeTab);
          fetchSummary();
          fetchPigsAndLitters();
        }
      } catch (err) {
        setCheckingAccess(false);
      }
    };
    checkAccess();
  }, []);

  useEffect(() => {
    if (userRole === "owner") {
      fetchRecords(activeTab);
    }
  }, [activeTab, userRole]);

  const fetchRecords = async (category: CategoryType) => {
    setLoading(true);
    try {
      const response = await fetch(`/api/financial-records?category=${category}`);
      const result = await response.json();
      if (result.error) throw new Error(result.error);
      setRecords(result.data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSummary = async () => {
    try {
      const response = await fetch("/api/financial-records?category=summary");
      const result = await response.json();
      if (!result.error) setSummary(result.data || []);
    } catch (err) {
      console.error("Failed to fetch summary:", err);
    }
  };

  const fetchPigsAndLitters = async () => {
    const { data: pigsData } = await supabase.from("pigs").select("id, tag_id, name").eq("status", "active");
    const { data: littersData } = await supabase.from("litters").select("id, litter_code");
    setPigs(pigsData || []);
    setLitters(littersData || []);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch("/api/financial-records", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category: activeTab, ...formData }),
      });

      const result = await response.json();
      if (result.error) throw new Error(result.error);

      setSuccess("Record saved successfully!");
      setShowForm(false);
      setFormData({});
      fetchRecords(activeTab);
      fetchSummary();
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this record?")) return;

    try {
      const response = await fetch(`/api/financial-records?category=${activeTab}&id=${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (result.error) throw new Error(result.error);

      setSuccess("Record deleted successfully!");
      fetchRecords(activeTab);
      fetchSummary();
    } catch (err: any) {
      setError(err.message);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-US", { style: "currency", currency: "PHP" }).format(amount || 0);
  };

  const formatDate = (date: string) => {
    return date ? new Date(date).toLocaleDateString() : "-";
  };

  const getCategoryIcon = (cat: string) => {
    const icons: Record<string, any> = {
      vet: Stethoscope,
      vaccine: Syringe,
      treatment: Pill,
      litter_feed: Wheat,
      employee_wages: Users,
      water: Droplets,
      electricity: Zap,
      sanitation: SprayCanIcon,
    };
    const Icon = icons[cat] || DollarSign;
    return <Icon className="h-4 w-4" />;
  };

  const getCategoryLabel = (cat: string) => {
    const labels: Record<string, string> = {
      vet: "Veterinary",
      vaccine: "Vaccines",
      treatment: "Treatments",
      litter_feed: "Litter Feed",
      employee_wages: "Wages",
      water: "Water",
      electricity: "Electricity",
      sanitation: "Sanitation",
    };
    return labels[cat] || cat;
  };

  const totalExpenses = summary.reduce((sum, s) => sum + (Number(s.total_amount) || 0), 0);

  // Loading state while checking access
  if (checkingAccess) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  // Access denied for non-owners
  if (userRole !== "owner") {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] space-y-4">
        <div className="p-4 rounded-full bg-destructive/10">
          <ShieldAlert className="h-12 w-12 text-destructive" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Access Restricted</h2>
        <p className="text-muted-foreground text-center max-w-md">
          Only farm owners can access financial records. Please contact the farm owner if you need access to this information.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Financial Records</h1>
          <p className="text-muted-foreground">Track all farm expenses and costs incrementally (Owner Access Only)</p>
        </div>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="mr-2 h-4 w-4" />
          Add Record
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert className="border-green-500 bg-green-50">
          <CheckCircle className="h-4 w-4 text-green-600" />
          <AlertDescription className="text-green-800">{success}</AlertDescription>
        </Alert>
      )}

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(totalExpenses)}</div>
            <p className="text-xs text-muted-foreground">All categories combined</p>
          </CardContent>
        </Card>
        {summary.slice(0, 3).map((s) => (
          <Card key={s.cost_category}>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">{getCategoryLabel(s.cost_category)}</CardTitle>
              {getCategoryIcon(s.cost_category)}
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(Number(s.total_amount))}</div>
              <p className="text-xs text-muted-foreground">{s.record_count} records</p>
            </CardContent>
          </Card>
        ))}
      </div>

      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as CategoryType)}>
        <TabsList className="grid w-full grid-cols-4 lg:grid-cols-8">
          <TabsTrigger value="vet" className="gap-1">
            <Stethoscope className="h-4 w-4" />
            <span className="hidden sm:inline">Vet</span>
          </TabsTrigger>
          <TabsTrigger value="vaccine" className="gap-1">
            <Syringe className="h-4 w-4" />
            <span className="hidden sm:inline">Vaccine</span>
          </TabsTrigger>
          <TabsTrigger value="treatment" className="gap-1">
            <Pill className="h-4 w-4" />
            <span className="hidden sm:inline">Treatment</span>
          </TabsTrigger>
          <TabsTrigger value="litter_feed" className="gap-1">
            <Wheat className="h-4 w-4" />
            <span className="hidden sm:inline">Feed</span>
          </TabsTrigger>
          <TabsTrigger value="wages" className="gap-1">
            <Users className="h-4 w-4" />
            <span className="hidden sm:inline">Wages</span>
          </TabsTrigger>
          <TabsTrigger value="water" className="gap-1">
            <Droplets className="h-4 w-4" />
            <span className="hidden sm:inline">Water</span>
          </TabsTrigger>
          <TabsTrigger value="electricity" className="gap-1">
            <Zap className="h-4 w-4" />
            <span className="hidden sm:inline">Electric</span>
          </TabsTrigger>
          <TabsTrigger value="sanitation" className="gap-1">
            <SprayCanIcon className="h-4 w-4" />
            <span className="hidden sm:inline">Sanitation</span>
          </TabsTrigger>
        </TabsList>

        {/* Form Card */}
        {showForm && (
          <Card className="mt-4">
            <CardHeader>
              <CardTitle>Add {getCategoryLabel(activeTab)} Cost</CardTitle>
              <CardDescription>Record a new expense entry</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Vet Cost Form */}
                {activeTab === "vet" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Pig (Optional)</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, pig_id: v })}>
                        <SelectTrigger><SelectValue placeholder="Select pig" /></SelectTrigger>
                        <SelectContent>
                          {pigs.map((p) => (
                            <SelectItem key={p.id} value={p.id}>{p.tag_id} - {p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Service Date *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, service_date: e.target.value })} />
                    </div>
                    <div>
                      <Label>Veterinarian Name</Label>
                      <Input onChange={(e) => setFormData({ ...formData, veterinarian_name: e.target.value })} />
                    </div>
                    <div>
                      <Label>Service Type *</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, service_type: v })}>
                        <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="consultation">Consultation</SelectItem>
                          <SelectItem value="surgery">Surgery</SelectItem>
                          <SelectItem value="emergency">Emergency</SelectItem>
                          <SelectItem value="checkup">Checkup</SelectItem>
                          <SelectItem value="deworming">Deworming</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Amount *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) })} />
                    </div>
                    <div className="md:col-span-2">
                      <Label>Notes</Label>
                      <Textarea onChange={(e) => setFormData({ ...formData, notes: e.target.value })} />
                    </div>
                  </div>
                )}

                {/* Vaccine Cost Form */}
                {activeTab === "vaccine" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Pig (Optional)</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, pig_id: v })}>
                        <SelectTrigger><SelectValue placeholder="Select pig" /></SelectTrigger>
                        <SelectContent>
                          {pigs.map((p) => (
                            <SelectItem key={p.id} value={p.id}>{p.tag_id} - {p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Vaccine Date *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, vaccine_date: e.target.value })} />
                    </div>
                    <div>
                      <Label>Vaccine Name *</Label>
                      <Input required onChange={(e) => setFormData({ ...formData, vaccine_name: e.target.value })} />
                    </div>
                    <div>
                      <Label>Vaccine Type</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, vaccine_type: v })}>
                        <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hog_cholera">Hog Cholera</SelectItem>
                          <SelectItem value="prrs">PRRS</SelectItem>
                          <SelectItem value="foot_mouth">Foot & Mouth</SelectItem>
                          <SelectItem value="circovirus">Circovirus</SelectItem>
                          <SelectItem value="erysipelas">Erysipelas</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Doses *</Label>
                      <Input type="number" required onChange={(e) => setFormData({ ...formData, doses: parseInt(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Cost Per Dose *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, cost_per_dose: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Total Cost *</Label>
                      <Input type="number" step="0.01" required value={formData.total_cost || ""} onChange={(e) => setFormData({ ...formData, total_cost: parseFloat(e.target.value) })} />
                    </div>
                  </div>
                )}

                {/* Treatment Cost Form */}
                {activeTab === "treatment" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Pig (Optional)</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, pig_id: v })}>
                        <SelectTrigger><SelectValue placeholder="Select pig" /></SelectTrigger>
                        <SelectContent>
                          {pigs.map((p) => (
                            <SelectItem key={p.id} value={p.id}>{p.tag_id} - {p.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Treatment Date *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, treatment_date: e.target.value })} />
                    </div>
                    <div>
                      <Label>Medicine Name *</Label>
                      <Input required onChange={(e) => setFormData({ ...formData, medicine_name: e.target.value })} />
                    </div>
                    <div>
                      <Label>Condition Treated</Label>
                      <Input onChange={(e) => setFormData({ ...formData, condition_treated: e.target.value })} />
                    </div>
                    <div>
                      <Label>Dosage</Label>
                      <Input onChange={(e) => setFormData({ ...formData, dosage: e.target.value })} />
                    </div>
                    <div>
                      <Label>Duration (days)</Label>
                      <Input type="number" onChange={(e) => setFormData({ ...formData, duration_days: parseInt(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Quantity *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Unit Cost *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, unit_cost: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Total Cost *</Label>
                      <Input type="number" step="0.01" required value={formData.total_cost || ""} onChange={(e) => setFormData({ ...formData, total_cost: parseFloat(e.target.value) })} />
                    </div>
                  </div>
                )}

                {/* Litter Feed Form */}
                {activeTab === "litter_feed" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Litter *</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, litter_id: v })}>
                        <SelectTrigger><SelectValue placeholder="Select litter" /></SelectTrigger>
                        <SelectContent>
                          {litters.map((l) => (
                            <SelectItem key={l.id} value={l.id}>{l.litter_code}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Feed Date *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, feed_date: e.target.value })} />
                    </div>
                    <div>
                      <Label>Feed Type *</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, feed_type: v })}>
                        <SelectTrigger><SelectValue placeholder="Select feed type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="super_creep">Super Creep</SelectItem>
                          <SelectItem value="starter">Starter</SelectItem>
                          <SelectItem value="grower">Grower</SelectItem>
                          <SelectItem value="finisher">Finisher</SelectItem>
                          <SelectItem value="lactation">Lactation</SelectItem>
                          <SelectItem value="gestation">Gestation</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Quantity (kg) *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, quantity_kg: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Cost Per Kg *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, cost_per_kg: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Piglet Count</Label>
                      <Input type="number" onChange={(e) => setFormData({ ...formData, piglet_count: parseInt(e.target.value) })} />
                    </div>
                  </div>
                )}

                {/* Feed Schedule Reference - Show below form for litter feed */}
                {activeTab === "litter_feed" && !showForm && (
                  <Card className="mt-6">
                    <CardHeader>
                      <CardTitle className="flex items-center gap-2">
                        <Wheat className="h-5 w-5" />
                        Feed Schedule & Price Management
                      </CardTitle>
                      <CardDescription>
                        Reference schedule based on pig age, with configurable prices for cost calculations
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <FeedScheduleManager />
                    </CardContent>
                  </Card>
                )}

                {/* Employee Wages Form */}
                {activeTab === "wages" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Employee Name *</Label>
                      <Input required onChange={(e) => setFormData({ ...formData, employee_name: e.target.value })} />
                    </div>
                    <div>
                      <Label>Role</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, role: v })}>
                        <SelectTrigger><SelectValue placeholder="Select role" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="farm_manager">Farm Manager</SelectItem>
                          <SelectItem value="attendant">Attendant</SelectItem>
                          <SelectItem value="veterinarian">Veterinarian</SelectItem>
                          <SelectItem value="cleaner">Cleaner</SelectItem>
                          <SelectItem value="security">Security</SelectItem>
                          <SelectItem value="driver">Driver</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Period Start *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, wage_period_start: e.target.value })} />
                    </div>
                    <div>
                      <Label>Period End *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, wage_period_end: e.target.value })} />
                    </div>
                    <div>
                      <Label>Base Wage *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, base_wage: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Overtime Hours</Label>
                      <Input type="number" step="0.5" onChange={(e) => setFormData({ ...formData, overtime_hours: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Overtime Rate</Label>
                      <Input type="number" step="0.01" onChange={(e) => setFormData({ ...formData, overtime_rate: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Bonuses</Label>
                      <Input type="number" step="0.01" onChange={(e) => setFormData({ ...formData, bonuses: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Deductions</Label>
                      <Input type="number" step="0.01" onChange={(e) => setFormData({ ...formData, deductions: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Total Wage *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, total_wage: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Payment Method</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, payment_method: v })}>
                        <SelectTrigger><SelectValue placeholder="Select method" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="cash">Cash</SelectItem>
                          <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                          <SelectItem value="mobile_money">Mobile Money</SelectItem>
                          <SelectItem value="cheque">Cheque</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                )}

                {/* Water Expenses Form */}
                {activeTab === "water" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Expense Date *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })} />
                    </div>
                    <div>
                      <Label>Source</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, source: v })}>
                        <SelectTrigger><SelectValue placeholder="Select source" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="municipal">Municipal</SelectItem>
                          <SelectItem value="borehole">Borehole</SelectItem>
                          <SelectItem value="tanker">Water Tanker</SelectItem>
                          <SelectItem value="rainwater">Rainwater</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Quantity (Liters)</Label>
                      <Input type="number" step="0.01" onChange={(e) => setFormData({ ...formData, quantity_liters: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Unit Cost</Label>
                      <Input type="number" step="0.0001" onChange={(e) => setFormData({ ...formData, unit_cost: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Total Amount *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, total_amount: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Invoice Number</Label>
                      <Input onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })} />
                    </div>
                  </div>
                )}

                {/* Electricity Expenses Form */}
                {activeTab === "electricity" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Expense Date *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })} />
                    </div>
                    <div>
                      <Label>Provider</Label>
                      <Input onChange={(e) => setFormData({ ...formData, provider: e.target.value })} />
                    </div>
                    <div>
                      <Label>Units Consumed (kWh)</Label>
                      <Input type="number" step="0.01" onChange={(e) => setFormData({ ...formData, units_consumed: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Unit Rate</Label>
                      <Input type="number" step="0.0001" onChange={(e) => setFormData({ ...formData, unit_rate: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Base Charge</Label>
                      <Input type="number" step="0.01" onChange={(e) => setFormData({ ...formData, base_charge: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Total Amount *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, total_amount: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Invoice Number</Label>
                      <Input onChange={(e) => setFormData({ ...formData, invoice_number: e.target.value })} />
                    </div>
                  </div>
                )}

                {/* Sanitation Expenses Form */}
                {activeTab === "sanitation" && (
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <Label>Expense Date *</Label>
                      <Input type="date" required onChange={(e) => setFormData({ ...formData, expense_date: e.target.value })} />
                    </div>
                    <div>
                      <Label>Item Type *</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, item_type: v })}>
                        <SelectTrigger><SelectValue placeholder="Select type" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="disinfectant">Disinfectant</SelectItem>
                          <SelectItem value="detergent">Detergent</SelectItem>
                          <SelectItem value="sanitizer">Sanitizer</SelectItem>
                          <SelectItem value="deodorizer">Deodorizer</SelectItem>
                          <SelectItem value="waste_disposal">Waste Disposal</SelectItem>
                          <SelectItem value="pest_control">Pest Control</SelectItem>
                          <SelectItem value="cleaning_tools">Cleaning Tools</SelectItem>
                          <SelectItem value="other">Other</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Item Name *</Label>
                      <Input required onChange={(e) => setFormData({ ...formData, item_name: e.target.value })} />
                    </div>
                    <div>
                      <Label>Brand</Label>
                      <Input onChange={(e) => setFormData({ ...formData, brand: e.target.value })} />
                    </div>
                    <div>
                      <Label>Quantity *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, quantity: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Unit</Label>
                      <Select onValueChange={(v) => setFormData({ ...formData, unit: v })} defaultValue="liters">
                        <SelectTrigger><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="liters">Liters</SelectItem>
                          <SelectItem value="kg">Kilograms</SelectItem>
                          <SelectItem value="pieces">Pieces</SelectItem>
                          <SelectItem value="gallons">Gallons</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Unit Cost *</Label>
                      <Input type="number" step="0.01" required onChange={(e) => setFormData({ ...formData, unit_cost: parseFloat(e.target.value) })} />
                    </div>
                    <div>
                      <Label>Supplier</Label>
                      <Input onChange={(e) => setFormData({ ...formData, supplier: e.target.value })} />
                    </div>
                  </div>
                )}

                <div className="flex gap-2 pt-4">
                  <Button type="submit" disabled={saving}>
                    {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                    Save Record
                  </Button>
                  <Button type="button" variant="outline" onClick={() => { setShowForm(false); setFormData({}); }}>
                    Cancel
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Records Table */}
        <Card className="mt-4">
          <CardHeader>
            <CardTitle>{getCategoryLabel(activeTab)} Records</CardTitle>
            <CardDescription>
              {records.length} record{records.length !== 1 ? "s" : ""} found
            </CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="flex items-center justify-center py-8">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            ) : records.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                No records found. Click "Add Record" to create one.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      {activeTab === "vet" && <><TableHead>Service Type</TableHead><TableHead>Veterinarian</TableHead></>}
                      {activeTab === "vaccine" && <><TableHead>Vaccine</TableHead><TableHead>Doses</TableHead></>}
                      {activeTab === "treatment" && <><TableHead>Medicine</TableHead><TableHead>Condition</TableHead></>}
                      {activeTab === "litter_feed" && <><TableHead>Feed Type</TableHead><TableHead>Quantity (kg)</TableHead></>}
                      {activeTab === "wages" && <><TableHead>Employee</TableHead><TableHead>Role</TableHead></>}
                      {activeTab === "water" && <><TableHead>Source</TableHead><TableHead>Quantity (L)</TableHead></>}
                      {activeTab === "electricity" && <><TableHead>Provider</TableHead><TableHead>Units (kWh)</TableHead></>}
                      {activeTab === "sanitation" && <><TableHead>Item</TableHead><TableHead>Type</TableHead></>}
                      <TableHead className="text-right">Amount</TableHead>
                      <TableHead>Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {records.map((record) => (
                      <TableRow key={record.id}>
                        <TableCell>
                          {formatDate(record.service_date || record.vaccine_date || record.treatment_date || 
                            record.feed_date || record.wage_period_start || record.expense_date)}
                        </TableCell>
                        {activeTab === "vet" && (
                          <>
                            <TableCell><Badge variant="outline">{record.service_type}</Badge></TableCell>
                            <TableCell>{record.veterinarian_name || "-"}</TableCell>
                          </>
                        )}
                        {activeTab === "vaccine" && (
                          <>
                            <TableCell>{record.vaccine_name}</TableCell>
                            <TableCell>{record.doses}</TableCell>
                          </>
                        )}
                        {activeTab === "treatment" && (
                          <>
                            <TableCell>{record.medicine_name}</TableCell>
                            <TableCell>{record.condition_treated || "-"}</TableCell>
                          </>
                        )}
                        {activeTab === "litter_feed" && (
                          <>
                            <TableCell><Badge variant="outline">{record.feed_type}</Badge></TableCell>
                            <TableCell>{record.quantity_kg}</TableCell>
                          </>
                        )}
                        {activeTab === "wages" && (
                          <>
                            <TableCell>{record.employee_name}</TableCell>
                            <TableCell><Badge variant="outline">{record.role}</Badge></TableCell>
                          </>
                        )}
                        {activeTab === "water" && (
                          <>
                            <TableCell><Badge variant="outline">{record.source}</Badge></TableCell>
                            <TableCell>{record.quantity_liters || "-"}</TableCell>
                          </>
                        )}
                        {activeTab === "electricity" && (
                          <>
                            <TableCell>{record.provider || "-"}</TableCell>
                            <TableCell>{record.units_consumed || "-"}</TableCell>
                          </>
                        )}
                        {activeTab === "sanitation" && (
                          <>
                            <TableCell>{record.item_name}</TableCell>
                            <TableCell><Badge variant="outline">{record.item_type}</Badge></TableCell>
                          </>
                        )}
                        <TableCell className="text-right font-medium">
                          {formatCurrency(record.amount || record.total_cost || record.total_wage || record.total_amount)}
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(record.id)}>
                            <Trash2 className="h-4 w-4 text-destructive" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>
      </Tabs>
    </div>
  );
}
