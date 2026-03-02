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

interface HealthCostFormProps {
  sowId?: string;
  onSubmit?: (data: HealthCostData) => void;
}

export interface HealthCostData {
  date: string;
  sow_id?: string;
  parity_number?: number;
  piglet_group_id?: string;
  medication: string;
  service?: string;
  quantity: number;
  unit_cost: number;
  total_cost: number;
  allocation_type: 'sow' | 'parity' | 'piglet_group' | 'farm_wide';
  notes?: string;
}

export function HealthCostForm({ sowId, onSubmit }: HealthCostFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<HealthCostData>({
    date: new Date().toISOString().split('T')[0],
    medication: '',
    quantity: 1,
    unit_cost: 0,
    total_cost: 0,
    allocation_type: sowId ? 'sow' : 'farm_wide',
    sow_id: sowId,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      if (onSubmit) {
        onSubmit(formData);
      } else {
        const response = await fetch('/api/health-costs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });

        if (!response.ok) {
          throw new Error('Failed to create health cost');
        }

        setFormData({
          date: new Date().toISOString().split('T')[0],
          medication: '',
          quantity: 1,
          unit_cost: 0,
          total_cost: 0,
          allocation_type: sowId ? 'sow' : 'farm_wide',
          sow_id: sowId,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const totalCost = formData.quantity * formData.unit_cost;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Record Health Cost</CardTitle>
        <CardDescription>Track veterinary services and medication expenses</CardDescription>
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
              <label className="text-sm font-medium">Allocation Type</label>
              <Select
                value={formData.allocation_type}
                onValueChange={(value: any) =>
                  setFormData({ ...formData, allocation_type: value })
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="sow">Per Sow</SelectItem>
                  <SelectItem value="parity">Per Parity</SelectItem>
                  <SelectItem value="piglet_group">Per Piglet Group</SelectItem>
                  <SelectItem value="farm_wide">Farm-Wide</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Medication / Service</label>
            <Input
              placeholder="e.g., Antibiotic injection, Vaccination, Pregnancy test"
              value={formData.medication}
              onChange={(e) =>
                setFormData({ ...formData, medication: e.target.value })
              }
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium">Quantity</label>
              <Input
                type="number"
                min="1"
                step="1"
                value={formData.quantity}
                onChange={(e) =>
                  setFormData({ ...formData, quantity: parseInt(e.target.value) })
                }
              />
            </div>

            <div>
              <label className="text-sm font-medium">Unit Cost ($)</label>
              <Input
                type="number"
                min="0"
                step="0.01"
                value={formData.unit_cost}
                onChange={(e) =>
                  setFormData({ ...formData, unit_cost: parseFloat(e.target.value) })
                }
              />
            </div>

            <div>
              <label className="text-sm font-medium">Total Cost</label>
              <div className="bg-primary/5 border border-primary/20 rounded px-3 py-2 flex items-center">
                <span className="text-sm font-semibold">${totalCost.toFixed(2)}</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Notes (Optional)</label>
            <Input
              placeholder="e.g., Pre-farrowing check, Follow-up treatment"
              value={formData.notes || ''}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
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
              'Record Health Cost'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
