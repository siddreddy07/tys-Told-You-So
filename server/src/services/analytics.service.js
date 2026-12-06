import { sql } from "../config/db.js"
import { cached, DAY } from "../lib/cache.js"

/*
 * The few numbers the admin dashboard shows. Only counts: no one's name, email, things or
 * bills ever come out of here. Days are India days (Asia/Kolkata), like the reminder emails.
 */

const TZ = "Asia/Kolkata"

/** The last `days` India dates, oldest first, so a quiet day shows as 0 instead of a gap. */
function lastDays(days) {
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: TZ }).format(new Date()) // YYYY-MM-DD
  const end = Date.parse(`${today}T00:00:00Z`)
  return Array.from({ length: days }, (_, i) =>
    new Date(end - (days - 1 - i) * 86400000).toISOString().slice(0, 10)
  )
}

/** { date, count } for every day, from rows of (day, n) that only have the days with something. */
const fillDays = (dates, rows) => {
  const byDay = new Map(rows.map((r) => [r.day, Number(r.n)]))
  return dates.map((date) => ({ date, count: byDay.get(date) ?? 0 }))
}

export async function getAnalytics(days) {
  const dates = lastDays(days)
  const since = sql`(now() at time zone ${TZ})::date - (${days}::int - 1)`
  const before = sql`(now() at time zone ${TZ})::date - (${days}::int * 2 - 1)`
  const asDay = (col) => sql`to_char((${col} at time zone ${TZ})::date, 'YYYY-MM-DD')`

  // Anything a person added: where "active" comes from.
  const activity = sql`(
    select user_id, created_at from warranty_cards
    union all select user_id, created_at from bills
    union all select user_id, created_at from repairs
    union all select user_id, created_at from reminders
  )`

  // All the queries go to the database in ONE request (a transaction), not one each.
  const [totalsRow, signups, active, userRange, activeNow, funnelRow, statusRow] =
    await sql.transaction([
      sql`select
        (select count(*) from neon_auth."user")::int as users,
        (select count(*) from warranty_cards)::int as things,
        (select count(*) from bills)::int as bills,
        (select count(*) from repairs)::int as repairs,
        (select count(*) from reminders)::int as reminders`,

      sql`select ${asDay(sql`"createdAt"`)} as day, count(*) as n
        from neon_auth."user" where "createdAt" >= ${since} group by 1`,
      sql`select ${asDay(sql`created_at`)} as day, count(distinct user_id) as n
        from ${activity} a where created_at >= ${since} group by 1`,

      sql`select
        (select count(*) from neon_auth."user" where "createdAt" >= ${since})::int as new_users,
        (select count(*) from neon_auth."user" where "createdAt" >= ${before} and "createdAt" < ${since})::int as new_users_before`,

      sql`select
        (select count(distinct user_id) from ${activity} a where created_at > now() - interval '7 days')::int as week`,

      // Each step is people who got that far (a person counts at every step they did).
      sql`select
        (select count(*) from neon_auth."user")::int as signed_up,
        (select count(distinct user_id) from warranty_cards)::int as added_thing,
        (select count(distinct user_id) from bills where warranty_card_id is not null)::int as attached_bill,
        (select count(distinct user_id) from repairs)::int as logged_repair,
        (select count(distinct user_id) from reminders where kind = 'service')::int as own_reminder`,

      // The same rule the app uses: ended before today, ending within 30 days, later, or no date.
      sql`select
        count(*) filter (where warranty_ends is null)::int as unknown,
        count(*) filter (where warranty_ends < (now() at time zone ${TZ})::date)::int as expired,
        count(*) filter (where warranty_ends >= (now() at time zone ${TZ})::date
          and warranty_ends <= (now() at time zone ${TZ})::date + 30)::int as soon,
        count(*) filter (where warranty_ends > (now() at time zone ${TZ})::date + 30)::int as active
        from warranty_cards`,
    ])

  const f = funnelRow[0]
  return {
    days,
    totals: totalsRow[0],
    users: {
      newInRange: userRange[0].new_users,
      newBefore: userRange[0].new_users_before,
      activeWeek: activeNow[0].week,
    },
    signupsByDay: fillDays(dates, signups),
    activeByDay: fillDays(dates, active),
    funnel: [
      { step: "Signed up", users: f.signed_up },
      { step: "Added a thing", users: f.added_thing },
      { step: "Attached a bill", users: f.attached_bill },
      { step: "Logged a repair", users: f.logged_repair },
      { step: "Made a reminder", users: f.own_reminder },
    ],
    warrantyStatus: statusRow[0],
  }
}

/**
 * The four numbers shown to visitors on the home page. Counts only, and the same for everyone,
 * so they're cached for 7 days and worked out only when nobody has asked for a week.
 */
export function getHomeStats() {
  return cached("stats:home", 7 * DAY, loadHomeStats)
}

async function loadHomeStats() {
  const [row] = await sql`select
    (select count(*) from neon_auth."user")::int as people,
    (select count(distinct user_id) from (
      select user_id, created_at from warranty_cards
      union all select user_id, created_at from bills
      union all select user_id, created_at from repairs
      union all select user_id, created_at from reminders
    ) a where created_at > now() - interval '7 days')::int as active,
    (select count(*) from warranty_cards)::int as things,
    (select count(*) from reminders)::int as reminders`
  return row
}
