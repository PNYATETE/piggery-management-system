'use client';

import React from "react"

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { AlertCircle, Loader2 } from 'lucide-react';

interface LaborCostFormProps {
  onSubmit?: (data: LaborCostData) => void;
  sowId?: string;
}

export interface LaborCostData {
  date: string;
  labor_category: 'feeding' | 'cleaning' | 'farrowing' | 'piglet_care' | 'other';
  hours?: number;
  fixed_cost?: number;
  hourly_rate?: number;
  allocation_method: 'per_sow' | 'per_parity' | 'farm_wide';
  sow_id?: string;
  parity_number?: number;
  description?: string;
}

export function LaborCostForm({ onSubmit, sowId }: LaborCostFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [useHours, setUseHours] = useState(true);
  const [formData, setFormData] = useState<LaborCostData>({
    date: new Date().toISOString().split('T')[0],
    labor_category: 'feeding',
    allocation_method: sowId ? 'per_sow' : 'farm_wide',
    sow_id: sowId,
    hours: 1,
    hourly_rate: 20,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (onSubmit) {
        onSubmit(formData);
      } else {
        const response = await fetch('/api/labor-costs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });

        if (!response.ok) {
          throw new Error('Failed to create labor cost');
        }

        setFormData({
          date: new Date().toISOString().split('T')[0],
          labor_category: 'feeding',
          allocation_method: sowId ? 'per_sow' : 'farm_wide',
          sow_id: sowId,
          hours: 1,
          hourly_rate: 20,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const totalCost = useHours
    ? (formData.hours || 0) * (formData.hourly_rate || 0)
    : formData.fixed_cost || 0;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Record Labor Cost</CardTitle>
        <CardDescription>Track labor expenses by category and allocation method</CardDescription>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-lg flex gap-2">
              <AlertCircle className="h-4 w-4 text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium">Date</label>
              <Input
                type="date"
                value={formData.date}
                onChange={(e) =>
                  setFormData({ ...formData, date: e.target.value })
                }
                required
              />
            </div>

            <div>
              <label className="text-sm font-medium">Labor Category</label>
              <Select
                value={formData.labor_category}
                onValueChange={(value: any) =>
                  setFormData({ ...formData, labor_category: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="feeding">Feeding</SelectItem>
                  <SelectItem value="cleaning">Cleaning</SelectItem>
                  <SelectItem value="farrowing">Farrowing</SelectItem>
                  <SelectItem value="piglet_care">Piglet Care</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="border rounded-lg p-4 space-y-3">
            <div className="flex gap-2">
              <label className="flex items-center gap-2 cursor-pointer flex-1">
                <input
                  type="radio"
                  checked={useHours}
                  onChange={() => setUseHours(true)}
                />
                <span className="text-sm">By Hours</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer flex-1">
                <input
                  type="radio"
                  checked={!useHours}
                  onChange={() => setUseHours(false)}
                />
                <span className="text-sm">Fixed Cost</span>
              </label>
            </div>

            {useHours ? (
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-sm font-medium">Hours</label>
                  <Input
                    type="number"
                    min="0.5"
                    step="0.5"
                    value={formData.hours}
                    onChange={(e) =>
                      setFormData({ ...formData, hours: parseFloat(e.target.value) })
                    }
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Hourly Rate ($)</label>
                  <Input
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.hourly_rate}
                    onChange={(e) =>
                      setFormData({ ...formData, hourly_rate: parseFloat(e.target.value) })
                    }
                  />
                </div>
              </div>
            ) : (
              <div>
                <label className="text-sm font-medium">Fixed Cost ($)</label>
                <Input
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.fixed_cost}
                  onChange={(e) =>
                    setFormData({ ...formData, fixed_cost: parseFloat(e.target.value) })
                  }
                />
              </div>
            )}

            <div className="bg-primary/5 p-2 rounded">
              <p className="text-sm font-semibold text-primary">Total Cost: ${totalCost.toFixed(2)}</p>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Allocation Method</label>
            <Select
              value={formData.allocation_method}
              onValueChange={(value: any) =>
                setFormData({ ...formData, allocation_method: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="per_sow">Per Sow</SelectItem>
                <SelectItem value="per_parity">Per Parity</SelectItem>
                <SelectItem value="farm_wide">Farm-Wide</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium">Notes (Optional)</label>
            <Input
              placeholder="e.g., Emergency farrowing assistance"
              value={formData.description || ''}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
            />
          </div>

          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                Saving...
              </>
            ) : (
              'Record Labor Cost'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
