import { useState } from "react";
import { Link } from "wouter";
import {
  useGetHealthEntries,
  useDeleteHealthEntry,
  useUpdateHealthEntry,
  getGetHealthEntriesQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Plus, Pencil, Trash2 } from "lucide-react";

type Entry = {
  id: number;
  date: string;
  steps: number | null;
  heartRateAvg: number | null;
  heartRateMin: number | null;
  heartRateMax: number | null;
  sleepHours: number | null;
  sleepQuality: number | null;
  caloriesBurned: number | null;
  caloriesIntake: number | null;
  weightKg: number | null;
  notes: string | null;
  createdAt: string;
};

function EditDialog({
  entry,
  onClose,
}: {
  entry: Entry;
  onClose: () => void;
}) {
  const queryClient = useQueryClient();
  const updateMutation = useUpdateHealthEntry();

  const [form, setForm] = useState({
    date: entry.date,
    steps: entry.steps?.toString() ?? "",
    heartRateAvg: entry.heartRateAvg?.toString() ?? "",
    heartRateMin: entry.heartRateMin?.toString() ?? "",
    heartRateMax: entry.heartRateMax?.toString() ?? "",
    sleepHours: entry.sleepHours?.toString() ?? "",
    sleepQuality: entry.sleepQuality?.toString() ?? "",
    caloriesBurned: entry.caloriesBurned?.toString() ?? "",
    caloriesIntake: entry.caloriesIntake?.toString() ?? "",
    weightKg: entry.weightKg?.toString() ?? "",
    notes: entry.notes ?? "",
  });

  const num = (v: string) => (v === "" ? null : Number(v));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate(
      {
        id: entry.id,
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
          onClose();
        },
      }
    );
  };

  const field = (key: keyof typeof form, label: string, type = "number") => (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input
        type={type}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
        className="mt-1 h-8 text-sm"
      />
    </div>
  );

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Entry — {entry.date}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-2 gap-3 py-4">
            <div className="col-span-2">
              <Label className="text-xs">Date</Label>
              <Input
                type="date"
                value={form.date}
                onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                className="mt-1 h-8 text-sm"
                required
              />
            </div>
            {field("steps", "Steps")}
            {field("heartRateAvg", "Avg Heart Rate (bpm)")}
            {field("heartRateMin", "Min HR")}
            {field("heartRateMax", "Max HR")}
            {field("sleepHours", "Sleep Hours")}
            {field("sleepQuality", "Sleep Quality (1-10)")}
            {field("caloriesBurned", "Calories Burned")}
            {field("caloriesIntake", "Calories Intake")}
            {field("weightKg", "Weight (kg)")}
            <div className="col-span-2">
              <Label className="text-xs">Notes</Label>
              <Input
                type="text"
                value={form.notes}
                onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))}
                className="mt-1 h-8 text-sm"
                placeholder="Optional notes"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="ghost" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" disabled={updateMutation.isPending}>
              {updateMutation.isPending ? "Saving..." : "Save"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export default function Log() {
  const queryClient = useQueryClient();
  const { data: entries, isLoading } = useGetHealthEntries({ limit: 100, offset: 0 });
  const deleteMutation = useDeleteHealthEntry();
  const [editEntry, setEditEntry] = useState<Entry | null>(null);
  const [deleteId, setDeleteId] = useState<number | null>(null);

  const handleDelete = () => {
    if (deleteId === null) return;
    deleteMutation.mutate(
      { id: deleteId },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getGetHealthEntriesQueryKey() });
          setDeleteId(null);
        },
      }
    );
  };

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Health Log</h1>
          <p className="text-sm text-muted-foreground">
            {entries?.length ?? 0} entries recorded
          </p>
        </div>
        <Link href="/add">
          <Button size="sm" className="gap-2">
            <Plus className="h-4 w-4" /> Add Entry
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-6 space-y-3">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : !entries || entries.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <p className="text-lg font-medium">No entries yet</p>
              <p className="mt-1 text-sm text-muted-foreground">Start by logging your first day of health data.</p>
              <Link href="/add">
                <Button className="mt-4 gap-2">
                  <Plus className="h-4 w-4" /> Add your first entry
                </Button>
              </Link>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border bg-muted/30">
                    {["Date", "Steps", "HR avg", "Sleep", "Quality", "Cal burned", "Weight", "Notes", ""].map(
                      (h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground"
                        >
                          {h}
                        </th>
                      )
                    )}
                  </tr>
                </thead>
                <tbody>
                  {(entries as Entry[]).map((entry, i) => (
                    <tr
                      key={entry.id}
                      className={`border-b border-border transition-colors hover:bg-muted/20 ${
                        i % 2 === 0 ? "" : "bg-muted/10"
                      }`}
                    >
                      <td className="px-4 py-3 font-medium tabular-nums">{entry.date}</td>
                      <td className="px-4 py-3 tabular-nums">
                        {entry.steps != null ? entry.steps.toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {entry.heartRateAvg != null ? `${entry.heartRateAvg} bpm` : "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {entry.sleepHours != null ? `${entry.sleepHours}h` : "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {entry.sleepQuality != null ? `${entry.sleepQuality}/10` : "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {entry.caloriesBurned != null ? entry.caloriesBurned.toLocaleString() : "—"}
                      </td>
                      <td className="px-4 py-3 tabular-nums">
                        {entry.weightKg != null ? `${entry.weightKg} kg` : "—"}
                      </td>
                      <td className="px-4 py-3 max-w-[180px] truncate text-muted-foreground">
                        {entry.notes ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7"
                            onClick={() => setEditEntry(entry)}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-destructive hover:text-destructive"
                            onClick={() => setDeleteId(entry.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      {editEntry && <EditDialog entry={editEntry} onClose={() => setEditEntry(null)} />}

      <AlertDialog open={deleteId !== null} onOpenChange={() => setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete entry?</AlertDialogTitle>
            <AlertDialogDescription>This action cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleDelete} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
