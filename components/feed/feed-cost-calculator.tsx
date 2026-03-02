"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Loader2, Calculator, Wheat, TrendingUp, AlertCircle } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";

interface FeedSchedule {
  id: string;
  age_weeks_start: number;
  age_weeks_end: number;
  feed_type: string;
  feed_per_pig_per_day_kg: number;
}

interface FeedType {
  id: string;
  feed_type: string;
  price_per_kg: number;
  description: string;
}

interface Litter {
  id: string;
  litter_code: string;
  birth_date: string;
  piglet_count: number;
}

interface DailyFeedCost {
  date: string;
  age_days: number;
  age_weeks: number;
  feed_type: string;
  feed_per_pig_kg: number;
  total_feed_kg: number;
  price_per_kg: number;
  daily_cost: number;
}

export function FeedCostCalculator() {
  const supabase = createClient();
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [feedSchedule, setFeedSchedule] = useState<FeedSchedule[]>([]);
  const [feedTypes, setFeedTypes] = useState<FeedType[]>([]);
  const [litters, setLitters] = useState<Litter[]>([]);
  
  const [selectedLitter, setSelectedLitter] = useState<string>("");
  const [customPigCount, setCustomPigCount] = useState<number>(0);
  const [customBirthDate, setCustomBirthDate] = useState<string>("");
  const [daysToCalculate, setDaysToCalculate] = useState<number>(30);
  
  const [dailyCosts, setDailyCosts] = useState<DailyFeedCost[]>([]);
  const [totalCost, setTotalCost] = useState<number>(0);
  const [totalFeed, setTotalFeed] = useState<number>(0);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      // Fetch feed schedule
      const { data: scheduleData } = await supabase
        .from("feed_schedule")
        .select("*")
        .order("age_weeks_start");
      
      // Fetch feed types with prices
      const { data: typesData } = await supabase
        .from("feed_types")
        .select("*")
        .order("feed_type");
      
      // Fetch active litters
      const { data: littersData } = await supabase
        .from("litters")
        .select("id, litter_code, birth_date, piglet_count")
        .eq("status", "active")
        .order("birth_date", { ascending: false });

      if (scheduleData) setFeedSchedule(scheduleData);
      if (typesData) setFeedTypes(typesData);
      if (littersData) setLitters(littersData);
    } catch (err) {
      setError("Failed to load feed data");
    } finally {
      setLoading(false);
    }
  };

  const calculateFeedCosts = () => {
    setCalculating(true);
    setError(null);

    try {
      let birthDate: Date;
      let pigCount: number;

      if (selectedLitter) {
        const litter = litters.find(l => l.id === selectedLitter);
        if (!litter) {
          setError("Selected litter not found");
          setCalculating(false);
          return;
        }
        birthDate = new Date(litter.birth_date);
        pigCount = litter.piglet_count;
      } else {
        if (!customBirthDate || customPigCount <= 0) {
          setError("Please select a litter or enter custom birth date and pig count");
          setCalculating(false);
          return;
        }
        birthDate = new Date(customBirthDate);
        pigCount = customPigCount;
      }

      const today = new Date();
      const costs: DailyFeedCost[] = [];
      let runningTotal = 0;
      let runningFeed = 0;

      for (let day = 0; day < daysToCalculate; day++) {
        const currentDate = new Date(today);
        currentDate.setDate(today.getDate() + day);

        const ageDays = Math.floor((currentDate.getTime() - birthDate.getTime()) / (1000 * 60 * 60 * 24));
        const ageWeeks = Math.floor(ageDays / 7);

        // Find matching feed schedule
        const schedule = feedSchedule.find(
          s => ageWeeks >= s.age_weeks_start && ageWeeks <= s.age_weeks_end
        );

        if (schedule) {
          // Find feed price
          const feedType = feedTypes.find(t => t.feed_type === schedule.feed_type);
          const pricePerKg = feedType?.price_per_kg || 0;

          const totalFeedKg = schedule.feed_per_pig_per_day_kg * pigCount;
          const dailyCost = totalFeedKg * pricePerKg;

          costs.push({
            date: currentDate.toISOString().split("T")[0],
            age_days: ageDays,
            age_weeks: ageWeeks,
            feed_type: schedule.feed_type,
            feed_per_pig_kg: schedule.feed_per_pig_per_day_kg,
            total_feed_kg: totalFeedKg,
            price_per_kg: pricePerKg,
            daily_cost: dailyCost,
          });

          runningTotal += dailyCost;
          runningFeed += totalFeedKg;
        }
      }

      setDailyCosts(costs);
      setTotalCost(runningTotal);
      setTotalFeed(runningFeed);
    } catch (err) {
      setError("Error calculating feed costs");
    } finally {
      setCalculating(false);
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat("en-PH", {
      style: "currency",
      currency: "PHP",
    }).format(amount);
  };

  const getFeedTypeColor = (feedType: string) => {
    switch (feedType) {
      case "super_creep": return "bg-pink-100 text-pink-800";
      case "starter": return "bg-blue-100 text-blue-800";
      case "grower": return "bg-green-100 text-green-800";
      case "finisher": return "bg-orange-100 text-orange-800";
      default: return "bg-gray-100 text-gray-800";
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-40">
        <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calculator className="h-5 w-5" />
            Feed Cost Calculator
          </CardTitle>
          <CardDescription>
            Calculate incremental daily feed costs based on pig age and feed schedule
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Select Litter</Label>
              <Select value={selectedLitter} onValueChange={setSelectedLitter}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a litter..." />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="custom">Custom Entry</SelectItem>
                  {litters.map((litter) => (
                    <SelectItem key={litter.id} value={litter.id}>
                      {litter.litter_code} ({litter.piglet_count} pigs)
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {(!selectedLitter || selectedLitter === "custom") && (
              <>
                <div className="space-y-2">
                  <Label>Birth Date</Label>
                  <Input
                    type="date"
                    value={customBirthDate}
                    onChange={(e) => setCustomBirthDate(e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Number of Pigs</Label>
                  <Input
                    type="number"
                    min="1"
                    value={customPigCount || ""}
                    onChange={(e) => setCustomPigCount(parseInt(e.target.value) || 0)}
                    placeholder="Enter pig count"
                  />
                </div>
              </>
            )}

            <div className="space-y-2">
              <Label>Days to Calculate</Label>
              <Select value={daysToCalculate.toString()} onValueChange={(v) => setDaysToCalculate(parseInt(v))}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="7">7 days</SelectItem>
                  <SelectItem value="14">14 days</SelectItem>
                  <SelectItem value="30">30 days</SelectItem>
                  <SelectItem value="60">60 days</SelectItem>
                  <SelectItem value="90">90 days</SelectItem>
                  <SelectItem value="180">180 days</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <Button onClick={calculateFeedCosts} disabled={calculating} className="w-full md:w-auto">
            {calculating ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Calculating...
              </>
            ) : (
              <>
                <Calculator className="mr-2 h-4 w-4" />
                Calculate Feed Costs
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {dailyCosts.length > 0 && (
        <>
          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Feed Cost</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-primary">{formatCurrency(totalCost)}</div>
                <p className="text-xs text-muted-foreground">
                  Over {daysToCalculate} days
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Total Feed Required</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold flex items-center gap-2">
                  <Wheat className="h-5 w-5 text-amber-600" />
                  {totalFeed.toFixed(2)} kg
                </div>
                <p className="text-xs text-muted-foreground">
                  Avg {(totalFeed / daysToCalculate).toFixed(2)} kg/day
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium text-muted-foreground">Average Daily Cost</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-green-600" />
                  {formatCurrency(totalCost / daysToCalculate)}
                </div>
                <p className="text-xs text-muted-foreground">
                  Per day
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Daily Breakdown Table */}
          <Card>
            <CardHeader>
              <CardTitle>Daily Feed Cost Breakdown</CardTitle>
              <CardDescription>Incremental feed costs based on age and feed type</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="max-h-96 overflow-y-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Age (Days)</TableHead>
                      <TableHead>Age (Weeks)</TableHead>
                      <TableHead>Feed Type</TableHead>
                      <TableHead className="text-right">Per Pig (kg)</TableHead>
                      <TableHead className="text-right">Total Feed (kg)</TableHead>
                      <TableHead className="text-right">Price/kg</TableHead>
                      <TableHead className="text-right">Daily Cost</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {dailyCosts.map((cost, index) => (
                      <TableRow key={index}>
                        <TableCell className="font-medium">{cost.date}</TableCell>
                        <TableCell>{cost.age_days}</TableCell>
                        <TableCell>{cost.age_weeks}</TableCell>
                        <TableCell>
                          <Badge className={getFeedTypeColor(cost.feed_type)}>
                            {cost.feed_type.replace("_", " ")}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">{cost.feed_per_pig_kg.toFixed(3)}</TableCell>
                        <TableCell className="text-right">{cost.total_feed_kg.toFixed(2)}</TableCell>
                        <TableCell className="text-right">{formatCurrency(cost.price_per_kg)}</TableCell>
                        <TableCell className="text-right font-medium">{formatCurrency(cost.daily_cost)}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Feed Schedule Reference */}
      <Card>
        <CardHeader>
          <CardTitle>Feed Schedule Reference</CardTitle>
          <CardDescription>Standard feed amounts by pig age</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Age Range (Weeks)</TableHead>
                <TableHead>Feed Type</TableHead>
                <TableHead className="text-right">Feed per Pig/Day (kg)</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {feedSchedule.map((schedule) => (
                <TableRow key={schedule.id}>
                  <TableCell>
                    Week {schedule.age_weeks_start} - {schedule.age_weeks_end}
                  </TableCell>
                  <TableCell>
                    <Badge className={getFeedTypeColor(schedule.feed_type)}>
                      {schedule.feed_type.replace("_", " ")}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {schedule.feed_per_pig_per_day_kg.toFixed(3)} kg
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Feed Prices */}
      <Card>
        <CardHeader>
          <CardTitle>Feed Prices</CardTitle>
          <CardDescription>Current prices per kilogram</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {feedTypes.map((feed) => (
              <div key={feed.id} className="p-4 border rounded-lg">
                <Badge className={`${getFeedTypeColor(feed.feed_type)} mb-2`}>
                  {feed.feed_type.replace("_", " ")}
                </Badge>
                <div className="text-xl font-bold">{formatCurrency(feed.price_per_kg)}</div>
                <div className="text-xs text-muted-foreground">per kg</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
