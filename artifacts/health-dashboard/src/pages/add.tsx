import { useState } from "react";
import { useLocation } from "wouter";
import { useCreateHealthEntry, getGetHealthEntriesQueryKey, getGetHealthSummaryQueryKey } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ArrowLeft, Check } from "lucide-react";
import { Link } from "wouter";

const today = () => new Date().toISOString().split("T")[0];

export default function AddEntry() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const createMutation = useCreateHealthEntry();
  const [success, setSuccess] = useState(false);

  const [form, setForm] = useState({
    date: today(),
    steps: "",
    heartRateAvg: "",
    heartRateMin: "",
    heartRateMax: "",
    sleepHours: "",
    sleepQuality: "",
    caloriesBurned: "",
    caloriesIntake: "",
    weightKg: "",
    notes: "",
  });

  const num = (v: string) => (v === "" ? null : Number(v));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    createMutation.mutate(
      {
        data: {
          date: form.date,
          steps: num(form.steps),
          heartRateAvg: num(form.heartRateAvg),
          heartRateMin: num(form.heartRateMin),
          heartRateMax: num(form.heartRateMax),
          sleepHours: num(form.sleepHours),
          sleepQuality: num(form.sleepQuality),
          caloriesBurned: num(form.caloriesBurned),
          caloriesIntake: num(form.caloriesIntake),
          weightKg: num(form.weightKg),
          notes: form.notes || null,
        },
      },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetHealthEntriesQueryKey() });
          queryClient.invalidateQueries({ queryKey: getGetHealthSummaryQueryKey() });
          setSuccess(true);
          setTimeout(() => navigate("/log"), 1200);
        },
      }
    );
  };

  const field = (
    key: keyof typeof form,
    label: string,
    placeholder: string,
    type = "number",
    hint?: string
  ) => (
    <div>
      <Label htmlFor={key} className="text-sm font-medium">
        {label}
      </Label>
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
      <Input
        id={key}
        type={type}
        placeholder={placeholder}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className="mt-1"
        min={type === "number" ? 0 : undefined}
      />
    </div>
  );

  return (
    <div className="max-w-xl">
      <div className="mb-6 flex items-center gap-3">
        <Link href="/log">
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold">Log a Day</h1>
          <p className="text-sm text-muted-foreground">All fields except date are optional</p>
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily Health Entry</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <Label htmlFor="date" className="text-sm font-medium">
                Date <span className="text-destructive">*</span>
              </Label>
              <Input
                id="date"
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="mt-1"
                required
              />
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">Activity</p>
              <div className="grid grid-cols-2 gap-4">
                {field("steps", "Steps", "e.g. 8500")}
                {field("caloriesBurned", "Calories Burned", "e.g. 2200")}
                {field("caloriesIntake", "Calories Intake", "e.g. 1900")}
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">Heart Rate (bpm)</p>
              <div className="grid grid-cols-3 gap-4">
                {field("heartRateAvg", "Average", "72")}
                {field("heartRateMin", "Min", "55")}
                {field("heartRateMax", "Max", "140")}
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">Sleep</p>
              <div className="grid grid-cols-2 gap-4">
                {field("sleepHours", "Hours slept", "7.5")}
                {field("sleepQuality", "Quality (1–10)", "8", "number", "How rested did you feel?")}
              </div>
            </div>

            <div className="border-t border-border pt-4">
              <p className="mb-3 text-xs font-medium uppercase tracking-wider text-muted-foreground">Body</p>
              {field("weightKg", "Weight (kg)", "72.5")}
            </div>

            <div className="border-t border-border pt-4">
              <Label htmlFor="notes" className="text-sm font-medium">Notes</Label>
              <Textarea
                id="notes"
                placeholder="How did you feel today? Anything notable?"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="mt-1 resize-none"
                rows={3}
              />
            </div>

            <Button
              type="submit"
              className="w-full gap-2"
              disabled={createMutation.isPending || success}
            >
              {success ? (
                <>
                  <Check className="h-4 w-4" /> Saved — redirecting...
                </>
              ) : createMutation.isPending ? (
                "Saving..."
              ) : (
                "Save Entry"
              )}
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
