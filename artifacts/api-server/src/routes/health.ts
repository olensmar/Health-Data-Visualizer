import { Router, type IRouter } from "express";
import { db, healthEntriesTable } from "@workspace/db";
import { HealthCheckResponse, CreateHealthEntryBody, UpdateHealthEntryBody } from "@workspace/api-zod";
import { desc, eq, sql } from "drizzle-orm";

const router: IRouter = Router();

router.get("/healthz", (_req, res) => {
  const data = HealthCheckResponse.parse({ status: "ok" });
  res.json(data);
});

router.get("/health/summary", async (req, res): Promise<void> => {
  try {
    const rows = await db.select().from(healthEntriesTable);
    if (rows.length === 0) {
      res.json({
        totalEntries: 0,
        avgSteps: null,
        avgHeartRate: null,
        avgSleepHours: null,
        avgCaloriesBurned: null,
        latestWeightKg: null,
        bestStepsDay: null,
        bestStepsCount: null,
      });
      return;
    }

    const totalEntries = rows.length;
    const withSteps = rows.filter((r) => r.steps !== null);
    const withHR = rows.filter((r) => r.heartRateAvg !== null);
    const withSleep = rows.filter((r) => r.sleepHours !== null);
    const withCal = rows.filter((r) => r.caloriesBurned !== null);
    const withWeight = rows.filter((r) => r.weightKg !== null).sort((a, b) => b.date.localeCompare(a.date));

    const avgSteps = withSteps.length > 0 ? withSteps.reduce((s, r) => s + r.steps!, 0) / withSteps.length : null;
    const avgHeartRate = withHR.length > 0 ? withHR.reduce((s, r) => s + r.heartRateAvg!, 0) / withHR.length : null;
    const avgSleepHours = withSleep.length > 0 ? withSleep.reduce((s, r) => s + r.sleepHours!, 0) / withSleep.length : null;
    const avgCaloriesBurned = withCal.length > 0 ? withCal.reduce((s, r) => s + r.caloriesBurned!, 0) / withCal.length : null;

    const bestStepsRow = withSteps.length > 0 ? withSteps.reduce((best, r) => (r.steps! > best.steps! ? r : best)) : null;

    res.json({
      totalEntries,
      avgSteps: avgSteps !== null ? Math.round(avgSteps) : null,
      avgHeartRate: avgHeartRate !== null ? Math.round(avgHeartRate * 10) / 10 : null,
      avgSleepHours: avgSleepHours !== null ? Math.round(avgSleepHours * 10) / 10 : null,
      avgCaloriesBurned: avgCaloriesBurned !== null ? Math.round(avgCaloriesBurned) : null,
      latestWeightKg: withWeight.length > 0 ? withWeight[0].weightKg : null,
      bestStepsDay: bestStepsRow ? bestStepsRow.date : null,
      bestStepsCount: bestStepsRow ? bestStepsRow.steps : null,
    });
  } catch (err) {
    req.log.error({ err }, "Failed to get health summary");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/health/trends", async (req, res): Promise<void> => {
  try {
    const days = parseInt(String(req.query.days ?? "30"), 10) || 30;
    const rows = await db
      .select()
      .from(healthEntriesTable)
      .orderBy(desc(healthEntriesTable.date))
      .limit(days);

    const sorted = [...rows].sort((a, b) => a.date.localeCompare(b.date));

    const trends = sorted.map((r) => ({
      date: r.date,
      steps: r.steps ?? null,
      heartRate: r.heartRateAvg ?? null,
      sleepHours: r.sleepHours ?? null,
      caloriesBurned: r.caloriesBurned ?? null,
      weightKg: r.weightKg ?? null,
    }));

    res.json(trends);
  } catch (err) {
    req.log.error({ err }, "Failed to get health trends");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.get("/health/entries", async (req, res): Promise<void> => {
  try {
    const limit = parseInt(String(req.query.limit ?? "50"), 10) || 50;
    const offset = parseInt(String(req.query.offset ?? "0"), 10) || 0;
    const rows = await db
      .select()
      .from(healthEntriesTable)
      .orderBy(desc(healthEntriesTable.date))
      .limit(limit)
      .offset(offset);

    res.json(
      rows.map((r) => ({
        id: r.id,
        date: r.date,
        steps: r.steps ?? null,
        heartRateAvg: r.heartRateAvg ?? null,
        heartRateMin: r.heartRateMin ?? null,
        heartRateMax: r.heartRateMax ?? null,
        sleepHours: r.sleepHours ?? null,
        sleepQuality: r.sleepQuality ?? null,
        caloriesBurned: r.caloriesBurned ?? null,
        caloriesIntake: r.caloriesIntake ?? null,
        weightKg: r.weightKg ?? null,
        notes: r.notes ?? null,
        createdAt: r.createdAt.toISOString(),
      }))
    );
  } catch (err) {
    req.log.error({ err }, "Failed to get health entries");
    res.status(500).json({ error: "Internal server error" });
  }
});

router.post("/health/entries", async (req, res): Promise<void> => {
  try {
    const body = CreateHealthEntryBody.parse(req.body);
    const [created] = await db.insert(healthEntriesTable).values(body).returning();
    res.status(201).json({
      id: created.id,
      date: created.date,
      steps: created.steps ?? null,
      heartRateAvg: created.heartRateAvg ?? null,
      heartRateMin: created.heartRateMin ?? null,
      heartRateMax: created.heartRateMax ?? null,
      sleepHours: created.sleepHours ?? null,
      sleepQuality: created.sleepQuality ?? null,
      caloriesBurned: created.caloriesBurned ?? null,
      caloriesIntake: created.caloriesIntake ?? null,
      weightKg: created.weightKg ?? null,
      notes: created.notes ?? null,
      createdAt: created.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to create health entry");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.put("/health/entries/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    const body = UpdateHealthEntryBody.parse(req.body);
    const [updated] = await db.update(healthEntriesTable).set(body).where(eq(healthEntriesTable.id, id)).returning();
    if (!updated) {
      res.status(404).json({ error: "Not found" });
      return;
    }
    res.json({
      id: updated.id,
      date: updated.date,
      steps: updated.steps ?? null,
      heartRateAvg: updated.heartRateAvg ?? null,
      heartRateMin: updated.heartRateMin ?? null,
      heartRateMax: updated.heartRateMax ?? null,
      sleepHours: updated.sleepHours ?? null,
      sleepQuality: updated.sleepQuality ?? null,
      caloriesBurned: updated.caloriesBurned ?? null,
      caloriesIntake: updated.caloriesIntake ?? null,
      weightKg: updated.weightKg ?? null,
      notes: updated.notes ?? null,
      createdAt: updated.createdAt.toISOString(),
    });
  } catch (err) {
    req.log.error({ err }, "Failed to update health entry");
    res.status(400).json({ error: "Invalid request" });
  }
});

router.delete("/health/entries/:id", async (req, res): Promise<void> => {
  try {
    const id = parseInt(req.params.id, 10);
    await db.delete(healthEntriesTable).where(eq(healthEntriesTable.id, id));
    res.status(204).send();
  } catch (err) {
    req.log.error({ err }, "Failed to delete health entry");
    res.status(500).json({ error: "Internal server error" });
  }
});

export default router;
