"use client";

import React from "react"

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle, CheckCircle } from "lucide-react";

interface ParityFormProps {
  sowId: string;
  onSuccess?: () => void;
  editingRecord?: {
    id: string;
    parity_number: number;
    piglets_born_alive: number;
    stillbirths: number;
    piglet_deaths_pre_weaning: number;
    farrowing_date?: string;
    weaning_date?: string;
    status: string;
  } | null;
}

export function ParityForm({ sowId, onSuccess, editingRecord }: ParityFormProps) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [formData, setFormData] = useState({
    parity_number: editingRecord?.parity_number || "",
    farrowing_date: editingRecord?.farrowing_date || "",
    piglets_born_alive: editingRecord?.piglets_born_alive || "",
    stillbirths: editingRecord?.stillbirths || "",
    piglet_deaths_pre_weaning: editingRecord?.piglet_deaths_pre_weaning || "",
    weaning_date: editingRecord?.weaning_date || "",
    status: editingRecord?.status || "active",
  });

  const handleChange = (field: string, value: string | number) => {
    setFormData((prev) => ({
      ...prev,
      [field]: value,
    }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(false);
    setLoading(true);

    try {
      const url = editingRecord ? "/api/parities" : "/api/parities";
      const method = editingRecord ? "PUT" : "POST";

      const payload = editingRecord
        ? {
            parity_id: editingRecord.id,
            piglets_born_alive: parseInt(String(formData.piglets_born_alive)) || 0,
            stillbirths: parseInt(String(formData.stillbirths)) || 0,
            piglet_deaths_pre_weaning: parseInt(String(formData.piglet_deaths_pre_weaning)) || 0,
            weaning_date: formData.weaning_date || null,
            status: formData.status,
          }
        : {
            sow_id: sowId,
            parity_number: parseInt(String(formData.parity_number)),
            farrowing_date: formData.farrowing_date,
            piglets_born_alive: parseInt(String(formData.piglets_born_alive)) || 0,
            stillbirths: parseInt(String(formData.stillbirths)) || 0,
            piglet_deaths_pre_weaning: parseInt(String(formData.piglet_deaths_pre_weaning)) || 0,
            weaning_date: formData.weaning_date || null,
            status: formData.status,
          };

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || "Failed to save parity record");
      }

      setSuccess(true);
      onSuccess?.();

      if (!editingRecord) {
        setFormData({
          parity_number: "",
          farrowing_date: "",
          piglets_born_alive: "",
          stillbirths: "",
          piglet_deaths_pre_weaning: "",
          weaning_date: "",
          status: "active",
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle>{editingRecord ? "Edit Parity Record" : "Add Parity Record"}</CardTitle>
        <CardDescription>
          Record piglet birth and mortality data for accurate parity tracking
        </CardDescription>
      </CardHeader>

      <form onSubmit={handleSubmit}>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {success && (
            <Alert className="border-green-200 bg-green-50 text-green-900">
              <CheckCircle className="h-4 w-4" />
              <AlertDescription>
                Parity record {editingRecord ? "updated" : "saved"} successfully!
              </AlertDescription>
            </Alert>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Parity Number - Disabled when editing */}
            {!editingRecord && (
              <div className="space-y-2">
                <Label htmlFor="parity_number">Parity Number *</Label>
                <Input
                  id="parity_number"
                  type="number"
                  min="1"
                  value={formData.parity_number}
                  onChange={(e) => handleChange("parity_number", e.target.value)}
                  required
                  placeholder="e.g., 1, 2, 3"
                />
              </div>
            )}

            {/* Farrowing Date */}
            <div className="space-y-2">
              <Label htmlFor="farrowing_date">Farrowing Date</Label>
              <Input
                id="farrowing_date"
                type="date"
                value={formData.farrowing_date}
                onChange={(e) => handleChange("farrowing_date", e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Piglets Born Alive */}
            <div className="space-y-2">
              <Label htmlFor="piglets_born_alive">Piglets Born Alive *</Label>
              <Input
                id="piglets_born_alive"
                type="number"
                min="0"
                value={formData.piglets_born_alive}
                onChange={(e) => handleChange("piglets_born_alive", e.target.value)}
                required
                placeholder="0"
              />
            </div>

            {/* Stillbirths */}
            <div className="space-y-2">
              <Label htmlFor="stillbirths">Stillbirths</Label>
              <Input
                id="stillbirths"
                type="number"
                min="0"
                value={formData.stillbirths}
                onChange={(e) => handleChange("stillbirths", e.target.value)}
                placeholder="0"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Piglet Deaths Pre-weaning */}
            <div className="space-y-2">
              <Label htmlFor="piglet_deaths">Piglet Deaths (Pre-weaning)</Label>
              <Input
                id="piglet_deaths"
                type="number"
                min="0"
                value={formData.piglet_deaths_pre_weaning}
                onChange={(e) => handleChange("piglet_deaths_pre_weaning", e.target.value)}
                placeholder="0"
              />
            </div>

            {/* Weaning Date */}
            <div className="space-y-2">
              <Label htmlFor="weaning_date">Weaning Date</Label>
              <Input
                id="weaning_date"
                type="date"
                value={formData.weaning_date}
                onChange={(e) => handleChange("weaning_date", e.target.value)}
              />
            </div>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <Label htmlFor="status">Status</Label>
            <Select value={formData.status} onValueChange={(value) => handleChange("status", value)}>
              <SelectTrigger id="status">
                <SelectValue placeholder="Select status" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Active</SelectItem>
                <SelectItem value="completed">Completed</SelectItem>
                <SelectItem value="aborted">Aborted</SelectItem>
                <SelectItem value="failed">Failed</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>

        <CardFooter>
          <Button type="submit" disabled={loading} className="w-full">
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : editingRecord ? (
              "Update Record"
            ) : (
              "Add Record"
            )}
          </Button>
        </CardFooter>
      </form>
    </Card>
  );
}
