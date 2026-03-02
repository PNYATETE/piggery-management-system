"use client";

import { FeedCostCalculator } from "@/components/feed/feed-cost-calculator";

export default function FeedCalculatorPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Feed Cost Calculator</h1>
        <p className="text-muted-foreground">
          Calculate incremental daily feed costs per litter based on pig age and feed schedule
        </p>
      </div>
      
      <FeedCostCalculator />
    </div>
  );
}
