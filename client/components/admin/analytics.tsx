"use client"

import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  XAxis,
  YAxis,
} from "recharts"

import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

/** What GET /admin/analytics returns. Counts only: no one's own data. */
export type Analytics = {
  days: number
  totals: {
    users: number
    things: number
    bills: number
    repairs: number
    reminders: number
  }
  users: {
    newInRange: number
    newBefore: number
    activeWeek: number
  }
  signupsByDay: { date: string; count: number }[]
  activeByDay: { date: string; count: number }[]
  funnel: { step: string; users: number }[]
  warrantyStatus: { active: number; soon: number; expired: number; unknown: number }
}

// The validated data palette: one blue for single series, the blue ramp (light to dark) for the
// funnel, the fixed status colours for warranty status (always beside a text label and a number).
const BLUE = "#257de0"
const FUNNEL_RAMP = ["#84b9f3", "#519ced", "#257de0", "#1b64be", "#0f4a96"]
const STATUS = { active: "#0aac23", soon: "#fbb315", expired: "#dc3c3d", unknown: "#b9b3bd" }
const GRID = "#efe4d4"
const TICK = { fill: "#6b6470", fontSize: 12 }

const RANGES = [7, 30, 90]

const shortDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" })
const longDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
  })
const number = (n: number) => n.toLocaleString("en-IN")
const percent = (part: number, whole: number) =>
  whole ? `${Math.round((part / whole) * 100)}%` : "0%"

/** A white sticker-book card with a short title. */
function Panel({
  title,
  className,
  children,
}: {
  title: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <Card className={cn("rounded-3xl border border-line bg-white py-5 shadow-none ring-0", className)}>
      <CardHeader>
        <CardTitle className="font-display text-lg font-extrabold">{title}</CardTitle>
      </CardHeader>
      <CardContent>{children}</CardContent>
    </Card>
  )
}

/** One headline number. */
function Stat({ label, value, note }: { label: string; value: string; note?: string }) {
  return (
    <div className="rounded-3xl border border-line bg-white p-4">
      <p className="text-sm text-ink-soft">{label}</p>
      <p className="mt-1 font-display text-4xl leading-none font-extrabold">{value}</p>
      {note && <p className="mt-2 text-xs text-ink-soft">{note}</p>}
    </div>
  )
}

/** Something per day: bars for counts, an area for a smooth line. */
function DayChart({
  data,
  label,
  kind,
}: {
  data: { date: string; count: number }[]
  label: string
  kind: "bar" | "area"
}) {
  const config = { count: { label, color: BLUE } } satisfies ChartConfig
  const axes = (
    <>
      <CartesianGrid vertical={false} stroke={GRID} />
      <XAxis
        dataKey="date"
        tickFormatter={shortDate}
        tickLine={false}
        axisLine={false}
        tickMargin={8}
        minTickGap={32}
        tick={TICK}
      />
      <YAxis width={28} allowDecimals={false} tickLine={false} axisLine={false} tick={TICK} />
      <ChartTooltip
        cursor={false}
        content={
          <ChartTooltipContent
            labelFormatter={(_value, payload) => longDate(String(payload?.[0]?.payload?.date))}
          />
        }
      />
    </>
  )
  return (
    <ChartContainer config={config} className="aspect-auto h-44 w-full md:h-52">
      {kind === "bar" ? (
        <BarChart accessibilityLayer data={data}>
          {axes}
          <Bar dataKey="count" fill="var(--color-count)" radius={[4, 4, 0, 0]} maxBarSize={20} />
        </BarChart>
      ) : (
        <AreaChart accessibilityLayer data={data}>
          {axes}
          <Area
            dataKey="count"
            type="monotone"
            stroke="var(--color-count)"
            strokeWidth={2}
            fill="var(--color-count)"
            fillOpacity={0.14}
          />
        </AreaChart>
      )}
    </ChartContainer>
  )
}

/** Names down the side, one bar each, the figure printed at the end of the bar. */
function Funnel({ steps }: { steps: { step: string; users: number }[] }) {
  const top = steps[0]?.users ?? 0
  const data = steps.map((s) => ({
    name: s.step,
    value: s.users,
    text: `${number(s.users)} · ${percent(s.users, top)}`,
  }))
  const config = { value: { label: "People", color: BLUE } } satisfies ChartConfig
  return (
    <ChartContainer config={config} className="aspect-auto w-full" style={{ height: data.length * 40 + 8 }}>
      <BarChart accessibilityLayer data={data} layout="vertical" margin={{ right: 92, left: 0 }}>
        <YAxis
          dataKey="name"
          type="category"
          width={118}
          tickLine={false}
          axisLine={false}
          tick={{ ...TICK, fill: "#26222b", fontSize: 13 }}
        />
        <XAxis type="number" hide />
        <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
        <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={18}>
          {data.map((_, i) => (
            <Cell key={i} fill={FUNNEL_RAMP[i]} />
          ))}
          <LabelList dataKey="text" position="right" offset={8} className="fill-ink text-xs font-bold" />
        </Bar>
      </BarChart>
    </ChartContainer>
  )
}

/** The first tab: four numbers, two charts. */
export function Overview({
  data,
  days,
  onDays,
  stale,
}: {
  data: Analytics
  days: number
  onDays: (days: number) => void
  stale: boolean
}) {
  const { totals, users } = data
  const delta = users.newInRange - users.newBefore
  return (
    <div className="flex flex-col gap-4">
      <ToggleGroup
        value={[String(days)]}
        onValueChange={(value) => value[0] && onDays(Number(value[0]))}
        aria-label="Time range"
        className="w-full gap-2 sm:ml-auto sm:w-fit"
      >
        {RANGES.map((r) => (
          <ToggleGroupItem
            key={r}
            value={String(r)}
            className="h-9 flex-1 rounded-full border-2 border-line bg-white px-4 text-sm font-bold data-pressed:border-ink data-pressed:bg-ink data-pressed:text-white sm:flex-none"
          >
            {r} days
          </ToggleGroupItem>
        ))}
      </ToggleGroup>

      <div className={cn("flex flex-col gap-4 transition-opacity", stale && "opacity-60")}>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Stat label="People" value={number(totals.users)} />
          <Stat
            label={`New, ${data.days} days`}
            value={number(users.newInRange)}
            note={`${delta >= 0 ? "+" : "−"}${Math.abs(delta)} vs before`}
          />
          <Stat
            label="Active this week"
            value={number(users.activeWeek)}
            note={`${percent(users.activeWeek, totals.users)} of people`}
          />
          <Stat label="Things saved" value={number(totals.things)} />
        </div>
        <div className="grid gap-4 lg:grid-cols-2">
          <Panel title="New sign-ups">
            <DayChart data={data.signupsByDay} label="New people" kind="bar" />
          </Panel>
          <Panel title="Active people">
            <DayChart data={data.activeByDay} label="Active people" kind="area" />
          </Panel>
        </div>
      </div>
    </div>
  )
}

/** The second tab: how far people get, and where the warranties stand. */
export function Usage({ data }: { data: Analytics }) {
  const { totals, warrantyStatus: status } = data
  const rows = [
    { key: "active", label: "Covered", color: STATUS.active, value: status.active },
    { key: "soon", label: "Ending soon", color: STATUS.soon, value: status.soon },
    { key: "expired", label: "Ended", color: STATUS.expired, value: status.expired },
    { key: "unknown", label: "No date", color: STATUS.unknown, value: status.unknown },
  ] as const
  const config = Object.fromEntries(
    rows.map((r) => [r.key, { label: r.label, color: r.color }])
  ) satisfies ChartConfig
  const all = rows.reduce((sum, r) => sum + r.value, 0)

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="How far people get">
        <Funnel steps={data.funnel} />
      </Panel>

      <div className="flex flex-col gap-4">
        <Panel title="Warranty status">
          {all === 0 ? (
            <p className="text-ink-soft">Nothing yet.</p>
          ) : (
            <>
              <ChartContainer config={config} className="aspect-auto h-12 w-full">
                <BarChart
                  accessibilityLayer
                  data={[{ all: "things", ...status }]}
                  layout="vertical"
                  margin={{ left: 0, right: 0, top: 0, bottom: 0 }}
                >
                  <YAxis dataKey="all" type="category" hide />
                  <XAxis type="number" hide domain={[0, all]} />
                  <ChartTooltip cursor={false} content={<ChartTooltipContent hideLabel />} />
                  {rows.map((r, i) => (
                    <Bar
                      key={r.key}
                      dataKey={r.key}
                      stackId="status"
                      fill={`var(--color-${r.key})`}
                      stroke="#ffffff"
                      strokeWidth={2}
                      radius={i === 0 ? [8, 0, 0, 8] : i === rows.length - 1 ? [0, 8, 8, 0] : 0}
                    />
                  ))}
                </BarChart>
              </ChartContainer>
              <ul className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2">
                {rows.map((r) => (
                  <li key={r.key} className="flex items-center gap-2">
                    <span className="size-3 shrink-0 rounded-sm" style={{ backgroundColor: r.color }} />
                    <span className="text-ink-soft">{r.label}</span>
                    <span className="ml-auto font-bold">{number(r.value)}</span>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Panel>

        <Panel title="In total">
          <dl className="divide-y divide-line">
            {[
              ["Things", totals.things],
              ["Bills", totals.bills],
              ["Repairs", totals.repairs],
              ["Reminders", totals.reminders],
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between py-2">
                <dt className="text-ink-soft">{label}</dt>
                <dd className="font-bold">{number(value as number)}</dd>
              </div>
            ))}
          </dl>
        </Panel>
      </div>
    </div>
  )
}
