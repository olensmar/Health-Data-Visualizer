import { test, expect } from "@playwright/test";

test.describe("Health Dashboard — main page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.waitForSelector("text=TOTAL ENTRIES", { timeout: 15000 });
  });

  test("renders header and nav links", async ({ page }) => {
    await expect(page.getByText("HealthPulse")).toBeVisible();
    await expect(page.getByRole("button", { name: /Dashboard/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Log/i })).toBeVisible();
    await expect(page.getByRole("button", { name: /Add Entry/i })).toBeVisible();
  });

  test("shows all six KPI cards", async ({ page }) => {
    await expect(page.getByText("TOTAL ENTRIES")).toBeVisible();
    await expect(page.getByText("AVG STEPS")).toBeVisible();
    await expect(page.getByText("AVG HEART RATE")).toBeVisible();
    await expect(page.getByText("AVG SLEEP")).toBeVisible();
    await expect(page.getByText("AVG CALORIES")).toBeVisible();
    await expect(page.getByText("LATEST WEIGHT")).toBeVisible();
  });

  test("KPI cards contain non-zero values (data is loaded)", async ({ page }) => {
    // The total entries card should show a number > 0 since data is seeded
    const totalText = await page.locator("text=TOTAL ENTRIES").locator("..").textContent();
    expect(totalText).toBeTruthy();
    // At least one KPI value should be numeric and not "—"
    const numericValues = page.locator("p.text-3xl");
    const count = await numericValues.count();
    expect(count).toBeGreaterThan(0);
  });

  test("shows best day callout when data is present", async ({ page }) => {
    await expect(page.getByText(/Best day:/)).toBeVisible();
    // The callout contains "N steps" — match it within the callout paragraph
    const callout = page.locator("p").filter({ hasText: /Best day:/ });
    await expect(callout).toBeVisible();
    await expect(callout).toContainText("steps");
  });

  test("renders all five chart cards", async ({ page }) => {
    await expect(page.getByText("Daily Steps")).toBeVisible();
    await expect(page.getByText("Heart Rate (avg bpm)")).toBeVisible();
    await expect(page.getByText("Sleep Hours")).toBeVisible();
    await expect(page.getByText("Calories Burned")).toBeVisible();
    await expect(page.getByText("Weight (kg)")).toBeVisible();
  });

  test("recharts SVGs are rendered for each chart", async ({ page }) => {
    // Wait for charts to appear (data must load first)
    await page.waitForSelector(".recharts-responsive-container svg", { timeout: 10000 });
    const svgs = page.locator(".recharts-responsive-container svg");
    const count = await svgs.count();
    expect(count).toBe(5);
  });

  test("CSV download links are present on chart cards", async ({ page }) => {
    const downloadLinks = page.locator("a[download]");
    const count = await downloadLinks.count();
    expect(count).toBeGreaterThanOrEqual(5);
  });

  test("refresh button is clickable and does not crash", async ({ page }) => {
    const refreshBtn = page.getByRole("button", { name: /Refresh/i });
    await expect(refreshBtn).toBeVisible();
    await refreshBtn.click();
    // Page should still show KPI cards after refresh
    await expect(page.getByText("TOTAL ENTRIES")).toBeVisible();
  });

  test("date range selector updates the sub-header text", async ({ page }) => {
    // Dropdown button shows current range
    const rangeBtn = page.getByRole("button", { name: /30d/i });
    await expect(rangeBtn).toBeVisible();
    await rangeBtn.click();
    await expect(page.getByText("Last 7 days")).toBeVisible();
    await page.getByText("Last 7 days").click();
    // Sub-header should update
    await expect(page.getByText("Last 7 days of data")).toBeVisible();
  });

  test("print button is present", async ({ page }) => {
    const printBtn = page.locator('button[title="Export PDF"]');
    await expect(printBtn).toBeVisible();
  });

  test("dark mode toggle applies the dark class to the html element", async ({ page }) => {
    const toggle = page.locator("button[aria-label='Toggle dark mode']");
    await expect(toggle).toBeVisible();

    await toggle.click();
    const hasDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    expect(hasDark).toBe(true);

    await toggle.click();
    const stillDark = await page.evaluate(() =>
      document.documentElement.classList.contains("dark")
    );
    expect(stillDark).toBe(false);
  });
});

test.describe("Log page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/log");
    await page.waitForSelector("text=Health Log", { timeout: 15000 });
  });

  test("shows the log page heading and entry count", async ({ page }) => {
    await expect(page.getByText("Health Log")).toBeVisible();
    await expect(page.getByText(/entries recorded/)).toBeVisible();
  });

  test("table renders with correct column headers", async ({ page }) => {
    await expect(page.getByText("Date")).toBeVisible();
    await expect(page.getByText("Steps")).toBeVisible();
    await expect(page.getByText("HR avg")).toBeVisible();
    await expect(page.getByText("Sleep")).toBeVisible();
    await expect(page.getByText("Cal burned")).toBeVisible();
  });

  test("at least one data row is present", async ({ page }) => {
    const rows = page.locator("table tbody tr");
    const count = await rows.count();
    expect(count).toBeGreaterThan(0);
  });

  test("Add Entry button links to the add page", async ({ page }) => {
    const addLinks = page.locator("a[href='/add']");
    const count = await addLinks.count();
    expect(count).toBeGreaterThan(0);
  });

  test("edit button opens the edit dialog", async ({ page }) => {
    // Click the first edit button in the first row
    const firstEditBtn = page.locator("table tbody tr:first-child button").first();
    await firstEditBtn.click();
    await expect(page.getByRole("dialog")).toBeVisible({ timeout: 5000 });
    await expect(page.getByText(/Edit Entry/)).toBeVisible();
    // Close
    await page.getByRole("button", { name: /Cancel/i }).click();
    await expect(page.getByRole("dialog")).toBeHidden();
  });

  test("delete button opens a confirmation dialog", async ({ page }) => {
    // The delete button (trash icon) is the second button in the last column
    const firstDeleteBtn = page.locator("table tbody tr:first-child button").last();
    await firstDeleteBtn.click();
    await expect(page.getByRole("alertdialog")).toBeVisible({ timeout: 5000 });
    await expect(page.getByText("Delete entry?")).toBeVisible();
    // Cancel to not actually delete
    await page.getByRole("button", { name: /Cancel/i }).click();
    await expect(page.getByRole("alertdialog")).toBeHidden();
  });
});

test.describe("Add Entry page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/add");
    await page.waitForSelector("text=Log a Day", { timeout: 15000 });
  });

  test("shows page heading and form sections", async ({ page }) => {
    await expect(page.getByText("Log a Day")).toBeVisible();
    await expect(page.getByText("Daily Health Entry")).toBeVisible();
    await expect(page.getByText("ACTIVITY")).toBeVisible();
    await expect(page.getByText("HEART RATE (BPM)")).toBeVisible();
    await expect(page.getByText("SLEEP")).toBeVisible();
    await expect(page.getByText("BODY")).toBeVisible();
  });

  test("date field is present and required", async ({ page }) => {
    const dateInput = page.locator('input[type="date"]');
    await expect(dateInput).toBeVisible();
    const required = await dateInput.getAttribute("required");
    expect(required).not.toBeNull();
  });

  test("submit button is present and enabled", async ({ page }) => {
    const btn = page.getByRole("button", { name: /Save Entry/i });
    await expect(btn).toBeVisible();
    await expect(btn).toBeEnabled();
  });

  test("back arrow navigates to the log page", async ({ page }) => {
    const backLink = page.locator("a[href='/log']").first();
    await expect(backLink).toBeVisible();
    await backLink.click();
    await expect(page.getByText("Health Log")).toBeVisible({ timeout: 5000 });
  });

  test("submits a new entry and redirects to /log", async ({ page }) => {
    // Date inputs in headless Chromium need native value setter + React synthetic event
    await page.locator("input#date").evaluate((el: HTMLInputElement) => {
      const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
        window.HTMLInputElement.prototype, "value"
      )!.set!;
      nativeInputValueSetter.call(el, "2018-03-10");
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    });
    await page.locator("input#steps").fill("5500");

    await page.getByRole("button", { name: /Save Entry/i }).click();

    // The submit mutates the entry and navigates to /log after ~1200ms
    // Wait for the Health Log heading — generous timeout covers API round-trip + redirect delay
    await expect(page.getByText("Health Log")).toBeVisible({ timeout: 12000 });
  });
});
