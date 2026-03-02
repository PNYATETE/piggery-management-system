"use client";

import React from "react"

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Loader2, AlertCircle } from "lucide-react";
import type { Breed, Pen, Pig, PigClass } from "@/lib/types/database";

interface PigFormProps {
  breeds: Breed[];
  pens: Pen[];
  sows: Pick<Pig, "id" | "tag_number" | "name">[];
  boars: Pick<Pig, "id" | "tag_number" | "name">[];
  pig?: Pig;
}

const pigClasses: { value: PigClass; label: string }[] = [
  { value: "sow", label: "Sow" },
  { value: "boar", label: "Boar" },
  { value: "gilt", label: "Gilt" },
  { value: "piglet", label: "Piglet" },
  { value: "grower", label: "Grower" },
  { value: "finisher", label: "Finisher" },
];

export function PigForm({ breeds, pens, sows, boars, pig }: PigFormProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    tag_number: pig?.tag_number || "",
    name: pig?.name || "",
    pig_class: pig?.pig_class || ("piglet" as PigClass),
    sex: pig?.sex || ("female" as "male" | "female"),
    breed_id: pig?.breed_id || "",
    pen_id: pig?.pen_id || "",
    birth_date: pig?.birth_date || "",
    acquisition_date: pig?.acquisition_date || new Date().toISOString().split("T")[0],
    acquisition_type: pig?.acquisition_type || ("born" as "born" | "purchased"),
    purchase_price: pig?.purchase_price?.toString() || "",
    weight_kg: pig?.weight_kg?.toString() || "",
    mother_id: pig?.mother_id || "",
    father_id: pig?.father_id || "",
    notes: pig?.notes || "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const supabase = createClient();

    const {
      data: { user },
    } = await supabase.auth.getUser();

    const pigData = {
      tag_number: formData.tag_number,
      name: formData.name || null,
      pig_class: formData.pig_class,
      sex: formData.sex,
      breed_id: formData.breed_id || null,
      pen_id: formData.pen_id || null,
      birth_date: formData.birth_date || null,
      acquisition_date: formData.acquisition_date,
      acquisition_type: formData.acquisition_type,
      purchase_price: formData.purchase_price
        ? parseFloat(formData.purchase_price)
        : null,
      weight_kg: formData.weight_kg ? parseFloat(formData.weight_kg) : null,
      mother_id: formData.mother_id || null,
      father_id: formData.father_id || null,
      notes: formData.notes || null,
      created_by: user?.id,
    };

    let result;
    if (pig) {
      result = await supabase
        .from("pigs")
        .update(pigData)
        .eq("id", pig.id)
        .select()
        .single();
    } else {
      result = await supabase.from("pigs").insert(pigData).select().single();
    }

    if (result.error) {
      setError(result.error.message);
      setLoading(false);
      return;
    }

    router.push(`/dashboard/pigs/${result.data.id}`);
    router.refresh();
  };

  return (
    <form onSubmit={handleSubmit}>
      <Card>
        <CardHeader>
          <CardTitle>{pig ? "Edit Pig" : "Pig Information"}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="tag_number">Tag Number *</Label>
              <Input
                id="tag_number"
                value={formData.tag_number}
                onChange={(e) =>
                  setFormData({ ...formData, tag_number: e.target.value })
                }
                placeholder="e.g., SOW-001"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="name">Name (Optional)</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) =>
                  setFormData({ ...formData, name: e.target.value })
                }
                placeholder="e.g., Bella"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="pig_class">Class *</Label>
              <Select
                value={formData.pig_class}
                onValueChange={(value) =>
                  setFormData({ ...formData, pig_class: value as PigClass })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select class" />
                </SelectTrigger>
                <SelectContent>
                  {pigClasses.map((cls) => (
                    <SelectItem key={cls.value} value={cls.value}>
                      {cls.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="sex">Sex *</Label>
              <Select
                value={formData.sex}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    sex: value as "male" | "female",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select sex" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="female">Female</SelectItem>
                  <SelectItem value="male">Male</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="breed_id">Breed</Label>
              <Select
                value={formData.breed_id}
                onValueChange={(value) =>
                  setFormData({ ...formData, breed_id: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select breed" />
                </SelectTrigger>
                <SelectContent>
                  {breeds.map((breed) => (
                    <SelectItem key={breed.id} value={breed.id}>
                      {breed.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="pen_id">Pen</Label>
              <Select
                value={formData.pen_id}
                onValueChange={(value) =>
                  setFormData({ ...formData, pen_id: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select pen" />
                </SelectTrigger>
                <SelectContent>
                  {pens.map((pen) => (
                    <SelectItem key={pen.id} value={pen.id}>
                      {pen.name} ({pen.pen_type})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="birth_date">Birth Date</Label>
              <Input
                id="birth_date"
                type="date"
                value={formData.birth_date}
                onChange={(e) =>
                  setFormData({ ...formData, birth_date: e.target.value })
                }
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="weight_kg">Weight (kg)</Label>
              <Input
                id="weight_kg"
                type="number"
                step="0.1"
                value={formData.weight_kg}
                onChange={(e) =>
                  setFormData({ ...formData, weight_kg: e.target.value })
                }
                placeholder="e.g., 120.5"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="acquisition_type">Acquisition Type *</Label>
              <Select
                value={formData.acquisition_type}
                onValueChange={(value) =>
                  setFormData({
                    ...formData,
                    acquisition_type: value as "born" | "purchased",
                  })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select type" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="born">Born on Farm</SelectItem>
                  <SelectItem value="purchased">Purchased</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="acquisition_date">Acquisition Date *</Label>
              <Input
                id="acquisition_date"
                type="date"
                value={formData.acquisition_date}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    acquisition_date: e.target.value,
                  })
                }
                required
              />
            </div>
          </div>

          {formData.acquisition_type === "purchased" && (
            <div className="space-y-2">
              <Label htmlFor="purchase_price">Purchase Price</Label>
              <Input
                id="purchase_price"
                type="number"
                step="0.01"
                value={formData.purchase_price}
                onChange={(e) =>
                  setFormData({ ...formData, purchase_price: e.target.value })
                }
                placeholder="e.g., 15000.00"
              />
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="mother_id">Mother (Dam)</Label>
              <Select
                value={formData.mother_id}
                onValueChange={(value) =>
                  setFormData({ ...formData, mother_id: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select mother" />
                </SelectTrigger>
                <SelectContent>
                  {sows.map((sow) => (
                    <SelectItem key={sow.id} value={sow.id}>
                      {sow.tag_number} {sow.name ? `(${sow.name})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="father_id">Father (Sire)</Label>
              <Select
                value={formData.father_id}
                onValueChange={(value) =>
                  setFormData({ ...formData, father_id: value })
                }
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select father" />
                </SelectTrigger>
                <SelectContent>
                  {boars.map((boar) => (
                    <SelectItem key={boar.id} value={boar.id}>
                      {boar.tag_number} {boar.name ? `(${boar.name})` : ""}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) =>
                setFormData({ ...formData, notes: e.target.value })
              }
              placeholder="Any additional notes about this pig..."
              rows={3}
            />
          </div>
        </CardContent>
        <CardFooter className="flex gap-4">
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
            disabled={loading}
          >
            Cancel
          </Button>
          <Button type="submit" disabled={loading}>
            {loading ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                {pig ? "Updating..." : "Creating..."}
              </>
            ) : pig ? (
              "Update Pig"
            ) : (
              "Add Pig"
            )}
          </Button>
        </CardFooter>
      </Card>
    </form>
  );
}
