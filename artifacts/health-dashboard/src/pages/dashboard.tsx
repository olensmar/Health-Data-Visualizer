import { useState, useCallback } from "react";
import {
  useGetHealthSummary,
  useGetHealthTrends,
  getGetHealthSummaryQueryKey,
  getGetHealthTrendsQueryKey,
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import {
  AreaChart,
  Area,
  LineChart,
  Line,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { CSVLink } from "react-csv";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  RefreshCw,
  Download,
  Printer,
  ChevronDown,
  Footprints,
  Heart,
  Moon,
  Flame,
  Weight,
  Trophy,
} from "lucide-react";

const CHART_COLORS = {
  steps: "hsl(211, 100%, 47%)",
  heartRate: "hsl(0, 91%, 34%)",
  sleep: "hsl(250, 100%, 68%)",
  calories: "hsl(130, 100%, 28%)",
  weight: "hsl(330, 81%, 60%)",
};

function KpiCard({
  label,
  value,
  sub,
  icon: Icon,
  loading,
}: {
  label: string;
  value: string | number | null;
  sub?: string;
  icon: React.ElementType;
  loading: boolean;
}) {
  return (
    <Card>
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
            {loading ? (
              <Skeleton className="mt-2 h-8 w-24" />
            ) : (
              <p className="mt-1 text-3xl font-bold tabular-nums">{value ?? "—"}</p>
            )}
            {sub && !loading && <p className="mt-1 text-xs text-muted-foreground">{sub}</p>}
          </div>
          <div className="rounded-lg bg-primary/10 p-2">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function ChartCard({
  title,
  csvData,
  csvFilename,
  children,
}: {
  title: string;
  csvData: object[];
  csvFilename: string;
  children: React.ReactNode;
}) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <CSVLink data={csvData} filename={csvFilename}>
          <Button variant="ghost" size="icon" className="h-7 w-7" title="Export CSV">
            <Download className="h-3.5 w-3.5" />
          </Button>
        </CSVLink>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  );
}

const AUTO_REFRESH_OPTIONS = [
  { label: "Off", value: 0 },
  { label: "30s", value: 30 },
  { label: "1 min", value: 60 },
  { label: "5 min", value: 300 },
];

export default function Dashboard() {
  const [days, setDays] = useState(30);
  const [autoRefresh, setAutoRefresh] = useState(0);
  const queryClient = useQueryClient();

  const { data: summary, isLoading: sumLoading, isFetching: sumFetching } = useGetHealthSummary();
  const { data: trends, isLoading: trendsLoading, isFetching: trendsFetching } = useGetHealthTrends(
    { days },
    { query: { queryKey: getGetHealthTrendsQueryKey({ days }) } }
  );

  const refresh = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: getGetHealthSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetHealthTrendsQueryKey({ days }) });
  }, [queryClient, days]);

  const isLoading = sumLoading || trendsLoading;
  const isFetching = sumFetching || trendsFetching;

  const trendData = (trends ?? []).map((t) => ({
    ...t,
    date: t.date.slice(5),
  }));

  return (
    <div>
      {/* Header */}
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Health Overview</h1>
          <p className="text-sm text-muted-foreground">Last {days} days of data</p>
        </div>
        <div className="flex items-center gap-2">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="outline" size="sm" className="gap-1">
                {days}d <ChevronDown className="h-3 w-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {[7, 14, 30, 60, 90].map((d) => (
                <DropdownMenuItem key={d} onClick={() => setDays(d)}>
                  Last {d} days
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>

          <div className="flex items-center rounded-md border border-border">
            <Button
              variant="ghost"
              size="sm"
              className="rounded-r-none border-r border-border px-3"
              onClick={refresh}
              disabled={isFetching}
            >
              <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
              <span className="ml-1.5">Refresh</span>
            </Button>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="sm" className="rounded-l-none px-2">
                  <ChevronDown className="h-3 w-3" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                {AUTO_REFRESH_OPTIONS.map((opt) => (
                  <DropdownMenuItem
                    key={opt.value}
                    onClick={() => setAutoRefresh(opt.value)}
                    className={autoRefresh === opt.value ? "font-medium" : ""}
                  >
                    Auto-refresh: {opt.label}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>

          <Button variant="outline" size="sm" onClick={() => window.print()} title="Export PDF">
            <Printer className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="mb-6 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <KpiCard
          label="Total Entries"
          value={summary?.totalEntries ?? null}
          icon={Footprints}
          loading={sumLoading}
        />
        <KpiCard
          label="Avg Steps"
          value={summary?.avgSteps != null ? summary.avgSteps.toLocaleString() : null}
          sub="per day"
          icon={Footprints}
          loading={sumLoading}
        />
        <KpiCard
          label="Avg Heart Rate"
          value={summary?.avgHeartRate != null ? `${summary.avgHeartRate} bpm` : null}
          icon={Heart}
          loading={sumLoading}
        />
        <KpiCard
          label="Avg Sleep"
          value={summary?.avgSleepHours != null ? `${summary.avgSleepHours}h` : null}
          icon={Moon}
          loading={sumLoading}
        />
        <KpiCard
          label="Avg Calories"
          value={summary?.avgCaloriesBurned != null ? summary.avgCaloriesBurned.toLocaleString() : null}
          sub="burned/day"
          icon={Flame}
          loading={sumLoading}
        />
        <KpiCard
          label="Latest Weight"
          value={summary?.latestWeightKg != null ? `${summary.latestWeightKg} kg` : null}
          icon={Weight}
          loading={sumLoading}
        />
      </div>

      {/* Best day callout */}
      {summary?.bestStepsDay && !sumLoading && (
        <div className="mb-6 flex items-center gap-3 rounded-lg border border-primary/20 bg-primary/5 px-4 py-3">
          <Trophy className="h-5 w-5 text-primary" />
          <p className="text-sm">
            Best day: <strong>{summary.bestStepsDay}</strong> with{" "}
            <strong>{summary.bestStepsCount?.toLocaleString()} steps</strong>
          </p>
        </div>
      )}

      {/* Charts */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Steps */}
        <ChartCard
          title="Daily Steps"
          csvData={trendData.map((t) => ({ date: t.date, steps: t.steps }))}
          csvFilename="steps.csv"
        >
          {trendsLoading ? (
            <Skeleton className="h-52 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="stepsGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.steps} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={CHART_COLORS.steps} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="steps"
                  stroke={CHART_COLORS.steps}
                  strokeWidth={2}
                  fill="url(#stepsGrad)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Heart Rate */}
        <ChartCard
          title="Heart Rate (avg bpm)"
          csvData={trendData.map((t) => ({ date: t.date, heartRate: t.heartRate }))}
          csvFilename="heart-rate.csv"
        >
          {trendsLoading ? (
            <Skeleton className="h-52 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <LineChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="heartRate"
                  stroke={CHART_COLORS.heartRate}
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </LineChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Sleep */}
        <ChartCard
          title="Sleep Hours"
          csvData={trendData.map((t) => ({ date: t.date, sleepHours: t.sleepHours }))}
          csvFilename="sleep.csv"
        >
          {trendsLoading ? (
            <Skeleton className="h-52 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={trendData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} domain={[0, 12]} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="sleepHours" fill={CHART_COLORS.sleep} radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Calories */}
        <ChartCard
          title="Calories Burned"
          csvData={trendData.map((t) => ({ date: t.date, caloriesBurned: t.caloriesBurned }))}
          csvFilename="calories.csv"
        >
          {trendsLoading ? (
            <Skeleton className="h-52 w-full" />
          ) : (
            <ResponsiveContainer width="100%" height={200}>
              <AreaChart data={trendData}>
                <defs>
                  <linearGradient id="calGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={CHART_COLORS.calories} stopOpacity={0.2} />
                    <stop offset="95%" stopColor={CHART_COLORS.calories} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                <Tooltip
                  contentStyle={{
                    background: "hsl(var(--card))",
                    border: "1px solid hsl(var(--border))",
                    borderRadius: "6px",
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="caloriesBurned"
                  stroke={CHART_COLORS.calories}
                  strokeWidth={2}
                  fill="url(#calGrad)"
                  dot={false}
                  activeDot={{ r: 4 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Weight — full width */}
        <div className="lg:col-span-2">
          <ChartCard
            title="Weight (kg)"
            csvData={trendData.map((t) => ({ date: t.date, weightKg: t.weightKg }))}
            csvFilename="weight.csv"
          >
            {trendsLoading ? (
              <Skeleton className="h-52 w-full" />
            ) : (
              <ResponsiveContainer width="100%" height={200}>
                <LineChart data={trendData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                  <XAxis dataKey="date" tick={{ fontSize: 11 }} tickLine={false} axisLine={false} />
                  <YAxis tick={{ fontSize: 11 }} tickLine={false} axisLine={false} domain={["auto", "auto"]} />
                  <Tooltip
                    contentStyle={{
                      background: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "6px",
                      fontSize: 12,
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weightKg"
                    stroke={CHART_COLORS.weight}
                    strokeWidth={2}
                    dot={{ r: 3, fill: CHART_COLORS.weight }}
                    activeDot={{ r: 5 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </ChartCard>
        </div>
      </div>
    </div>
  );
}
