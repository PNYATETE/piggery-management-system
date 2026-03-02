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

interface BreedingCostFormProps {
  sowId?: string;
  parityNumber?: number;
  onSubmit?: (data: BreedingCostData) => void;
}

export interface BreedingCostData {
  date: string;
  sow_id: string;
  parity_number: number;
  cost_type: 'ai_semen' | 'boar_service' | 'pregnancy_test' | 'farrowing_help' | 'other';
  description?: string;
  quantity?: number;
  unit_cost: number;
  total_cost: number;
  notes?: string;
}

export function BreedingCostForm({ sowId, parityNumber, onSubmit }: BreedingCostFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [formData, setFormData] = useState<BreedingCostData>({
    date: new Date().toISOString().split('T')[0],
    sow_id: sowId || '',
    parity_number: parityNumber || 1,
    cost_type: 'ai_semen',
    quantity: 1,
    unit_cost: 0,
    total_cost: 0,
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!formData.sow_id) {
      setError('Please select a sow');
      return;
    }

    setLoading(true);

    try {
      if (onSubmit) {
        onSubmit(formData);
      } else {
        const response = await fetch('/api/breeding-costs', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(formData),
        });

        if (!response.ok) {
          throw new Error('Failed to create breeding cost');
        }

        setFormData({
          date: new Date().toISOString().split('T')[0],
          sow_id: sowId || '',
          parity_number: parityNumber || 1,
          cost_type: 'ai_semen',
          quantity: 1,
          unit_cost: 0,
          total_cost: 0,
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  const totalCost = (formData.quantity || 1) * formData.unit_cost;

  const costTypeDescriptions: Record<string, string> = {
    ai_semen: 'Artificial Insemination Semen',
    boar_service: 'Boar Service Fee',
    pregnancy_test: 'Pregnancy Testing',
    farrowing_help: 'Farrowing Assistance',
    other: 'Other Breeding Cost',
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>Record Breeding Cost</CardTitle>
        <CardDescription>Track breeding and reproduction expenses</CardDescription>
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
              <label className="text-sm font-medium">Parity Number</label>
              <Input
                type="number"
                min="1"
                value={formData.parity_number}
                onChange={(e) =>
                  setFormData({ ...formData, parity_number: parseInt(e.target.value) })
                }
              />
            </div>
          </div>

          <div>
            <label className="text-sm font-medium">Cost Type</label>
            <Select
              value={formData.cost_type}
              onValueChange={(value: any) =>
                setFormData({ ...formData, cost_type: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ai_semen">Artificial Insemination Semen</SelectItem>
                <SelectItem value="boar_service">Boar Service Fee</SelectItem>
                <SelectItem value="pregnancy_test">Pregnancy Testing</SelectItem>
                <SelectItem value="farrowing_help">Farrowing Assistance</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium">Description (Optional)</label>
            <Input
              placeholder="e.g., Service details or notes"
              value={formData.description || ''}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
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
              placeholder="e.g., Service provider, additional details"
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
              'Record Breeding Cost'
            )}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
