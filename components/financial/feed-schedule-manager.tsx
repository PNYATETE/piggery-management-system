"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Loader2, Save, Wheat, Calculator, Plus } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface FeedSchedule {
  id: string;
  week_start: number;
  week_end: number;
  feed_type: string;
  grams_per_day: number;
  feeds_per_day: number;
}

interface FeedType {
  id: string;
  feed_type: string;
  feed_name: string;
  price_per_kg: number;
}

interface Litter {
  id: string;
  litter_code: string;
  birth_date: string;
  piglet_count: number;
}

export function FeedScheduleManager() {
  const supabase = createClient();
  const [activeTab, setActiveTab] = useState("schedule");
  const [schedule, setSchedule] = useState<FeedSchedule[]>([]);
  const [feedTypes, setFeedTypes] = useState<FeedType[]>([]);
  const [litters, setLitters] = useState<Litter[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isOwner, setIsOwner] = useState(false);

  // Daily feed record form
  const [selectedLitter, setSelectedLitter] = useState("");
  const [feedDate, setFeedDate] = useState(new Date().toISOString().split("T")[0]);
  const [feedType, setFeedType] = useState("starter");
  const [quantityKg, setQuantityKg] = useState("");
  const [pigletCount, setPigletCount] = useState("");
  const [notes, setNotes] = useState("");

  useEffect(() => {
    fetchData();
    checkUserRole();
  }, []);

  const checkUserRole = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", user.id)
        .single();
      setIsOwner(profile?.role === "owner");
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch feed schedule
      const { data: scheduleData } = await supabase
        .from("feed_schedule")
        .select("*")
        .order("week_start", { ascending: true });
      
      if (scheduleData) setSchedule(scheduleData);

      // Fetch feed types
      const { data: typesData } = await supabase
        .from("feed_types")
        .select("*")
        .order("feed_name");
      
      if (typesData) setFeedTypes(typesData);

      // Fetch active litters
      const { data: littersData } = await supabase
        .from("litters")
        .select("id, litter_code, birth_date, piglet_count")
        .eq("status", "active")
        .order("birth_date", { ascending: false });
      
      if (littersData) setLitters(littersData);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateFeedPrice = async (feedTypeCode: string, newPrice: number) => {
    setSaving(true);
    setError(null);
    try {
      const response = await fetch("/api/feed-schedule", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ feed_type: feedTypeCode, price_per_kg: newPrice }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setFeedTypes(feedTypes.map(ft => 
        ft.feed_type === feedTypeCode ? { ...ft, price_per_kg: newPrice } : ft
      ));
      setSuccess("Feed price updated successfully");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const recordDailyFeed = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLitter || !quantityKg) return;

    setSaving(true);
    setError(null);
    try {
      const selectedType = feedTypes.find(ft => ft.feed_type === feedType);
      const costPerKg = selectedType?.price_per_kg || 0;

      const response = await fetch("/api/feed-schedule", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          litter_id: selectedLitter,
          feed_date: feedDate,
          feed_type: feedType,
          quantity_kg: parseFloat(quantityKg),
          cost_per_kg: costPerKg,
          piglet_count: pigletCount ? parseInt(pigletCount) : null,
          notes,
        }),
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.error);

      setSuccess("Feed record added successfully");
      // Reset form
      setQuantityKg("");
      setNotes("");
      setTimeout(() => setSuccess(null), 3000);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const calculateDailyCost = (grams: number, feedTypeCode: string) => {
    const type = feedTypes.find(ft => ft.feed_type === feedTypeCode);
    if (!type) return 0;
    return (grams / 1000) * type.price_per_kg;
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}
      {success && (
        <Alert className="border-green-500 bg-green-50 text-green-800">
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="schedule">Feed Schedule</TabsTrigger>
          <TabsTrigger value="prices">Feed Prices</TabsTrigger>
          <TabsTrigger value="record">Record Daily Feed</TabsTrigger>
        </TabsList>

        <TabsContent value="schedule" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Wheat className="h-5 w-5" />
                Standard Feeding Schedule by Age
              </CardTitle>
              <CardDescription>
                Reference table for daily feed requirements per pig based on age in weeks
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Age (Weeks)</TableHead>
                    <TableHead>Feed Type</TableHead>
                    <TableHead className="text-right">Grams/Day</TableHead>
                    <TableHead className="text-right">Feeds/Day</TableHead>
                    <TableHead className="text-right">Cost/Day/Pig</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {schedule.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className="font-medium">
                        {row.week_start === row.week_end 
                          ? `Week ${row.week_start}`
                          : row.week_end === 999 
                            ? `Week ${row.week_start}+`
                            : `Weeks ${row.week_start}-${row.week_end}`
                        }
                      </TableCell>
                      <TableCell>
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          row.feed_type === "super_creep" ? "bg-yellow-100 text-yellow-800" :
                          row.feed_type === "starter" ? "bg-blue-100 text-blue-800" :
                          row.feed_type === "grower" ? "bg-green-100 text-green-800" :
                          "bg-purple-100 text-purple-800"
                        }`}>
                          {feedTypes.find(ft => ft.feed_type === row.feed_type)?.feed_name || row.feed_type}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">{row.grams_per_day}g</TableCell>
                      <TableCell className="text-right">{row.feeds_per_day}x</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatCurrency(calculateDailyCost(row.grams_per_day, row.feed_type))}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="prices" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Feed Type Prices
              </CardTitle>
              <CardDescription>
                {isOwner 
                  ? "Update feed prices to calculate accurate daily costs"
                  : "Current feed prices per kilogram (only owners can edit)"
                }
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {feedTypes.map((type) => (
                  <div key={type.id} className="flex items-center gap-4 p-4 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{type.feed_name}</h4>
                      <p className="text-sm text-muted-foreground capitalize">{type.feed_type.replace("_", " ")}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm text-muted-foreground">PHP</span>
                      <Input
                        type="number"
                        step="0.01"
                        value={type.price_per_kg}
                        onChange={(e) => {
                          const newPrice = parseFloat(e.target.value);
                          setFeedTypes(feedTypes.map(ft => 
                            ft.id === type.id ? { ...ft, price_per_kg: newPrice } : ft
                          ));
                        }}
                        className="w-24"
                        disabled={!isOwner || saving}
                      />
                      <span className="text-sm text-muted-foreground">/kg</span>
                      {isOwner && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => updateFeedPrice(type.feed_type, type.price_per_kg)}
                          disabled={saving}
                        >
                          {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="record" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Plus className="h-5 w-5" />
                Record Daily Feed for Litter
              </CardTitle>
              <CardDescription>
                Track incremental feed consumption per litter per day
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={recordDailyFeed} className="space-y-4">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="litter">Litter</Label>
                    <Select value={selectedLitter} onValueChange={setSelectedLitter}>
                      <SelectTrigger>
                        <SelectValue placeholder="Select litter" />
                      </SelectTrigger>
                      <SelectContent>
                        {litters.map((litter) => (
                          <SelectItem key={litter.id} value={litter.id}>
                            {litter.litter_code} ({litter.piglet_count} piglets)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="feedDate">Feed Date</Label>
                    <Input
                      id="feedDate"
                      type="date"
                      value={feedDate}
                      onChange={(e) => setFeedDate(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="feedType">Feed Type</Label>
                    <Select value={feedType} onValueChange={setFeedType}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {feedTypes.map((type) => (
                          <SelectItem key={type.id} value={type.feed_type}>
                            {type.feed_name} ({formatCurrency(type.price_per_kg)}/kg)
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="quantity">Quantity (kg)</Label>
                    <Input
                      id="quantity"
                      type="number"
                      step="0.01"
                      placeholder="e.g., 5.5"
                      value={quantityKg}
                      onChange={(e) => setQuantityKg(e.target.value)}
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="pigletCount">Piglet Count (optional)</Label>
                    <Input
                      id="pigletCount"
                      type="number"
                      placeholder="Current piglet count"
                      value={pigletCount}
                      onChange={(e) => setPigletCount(e.target.value)}
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="notes">Notes (optional)</Label>
                    <Input
                      id="notes"
                      placeholder="Any observations..."
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                    />
                  </div>
                </div>

                {quantityKg && (
                  <div className="p-4 bg-muted rounded-lg">
                    <p className="text-sm font-medium">
                      Estimated Cost: {formatCurrency(
                        parseFloat(quantityKg) * (feedTypes.find(ft => ft.feed_type === feedType)?.price_per_kg || 0)
                      )}
                    </p>
                  </div>
                )}

                <Button type="submit" disabled={saving || !selectedLitter || !quantityKg}>
                  {saving ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Recording...
                    </>
                  ) : (
                    <>
                      <Plus className="mr-2 h-4 w-4" />
                      Record Feed
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
