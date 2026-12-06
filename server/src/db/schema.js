import { sql } from "drizzle-orm"
import { boolean, date, index, integer, numeric, pgSchema, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core"

// Neon Auth owns this table. Declared only so our tables can reference user ids;
// drizzle-kit never touches it (drizzle.config.js filters to "public").
const neonAuth = pgSchema("neon_auth")
export const users = neonAuth.table("user", {
  id: uuid().primaryKey(),
  name: text(),
  email: text().notNull(), // where reminder emails go
})

const timestamps = {
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date()),
}

// The soft colours an avatar can get. Picked at random once, then kept.
export const AVATAR_COLORS = ["#fff0bf", "#d4f5df", "#ffdbe6", "#d9ecff", "#e8dcff", "#ffe2cc"]

// Our own per-user data (Neon Auth owns the user table, so we don't add columns there).
export const profiles = pgTable("profiles", {
  userId: uuid()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  avatarColor: text().notNull(),
  // The user's own currency (3-letter code). Null until they pick one in Settings.
  currency: text(),
  // Everyone is a "user". An "admin" can open the admin dashboard. Set only here in the
  // database / by the server, never from anything the app sends (sign-up writes "user").
  userType: text({ enum: ["user", "admin"] }).notNull().default("user"),
  ...timestamps,
})

// The user's Pro plan, one row per user (none = Free). Monthly only for now.
// Kept in step with Dodo Payments by its webhooks. Pro isn't stored as a switch:
// it's worked out from this row every time (services/subscription.service.js).
export const subscriptions = pgTable("subscriptions", {
  userId: uuid()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  // dodo = they pay through Dodo Payments; comp = we gave it free (testers, friends), set by hand.
  provider: text({ enum: ["dodo", "comp"] }).notNull(),
  subscriptionId: text().unique(), // Dodo's sub_…, to match its webhooks; null for comp
  customerId: text(), // Dodo's cus_…, for their customer portal later; null for comp
  plan: text({ enum: ["monthly"] }).notNull().default("monthly"),
  // Dodo's own statuses. Pro: active, past_due (Dodo's grace), cancelled until the paid month ends.
  status: text({
    enum: ["pending", "active", "past_due", "on_hold", "paused", "cancelled", "failed", "expired"],
  }).notNull(),
  currentPeriodEnd: timestamp({ withTimezone: true }), // Dodo's next billing date; null for comp = no end
  cancelAtPeriodEnd: boolean().notNull().default(false),
  eventAt: timestamp({ withTimezone: true }), // time of the newest Dodo event applied; older ones are ignored
  proEmailFor: text(), // the subscription the "You're Pro now" email was sent for, so it goes once
  ...timestamps,
})

// Every Dodo webhook we've handled, by its webhook-id, so a retried one is never applied twice.
export const billingEvents = pgTable("billing_events", {
  id: text().primaryKey(),
  type: text().notNull(),
  createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
})

// One thing a user owns, with its warranty details.
export const warrantyCards = pgTable(
  "warranty_cards",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    name: text().notNull(),
    brand: text(),
    category: text({ enum: ["Electronics", "Kitchen", "Home", "Vehicles", "Other"] }),
    seller: text(),
    price: numeric({ precision: 12, scale: 2, mode: "number" }),
    currency: text().notNull().default("INR"), // of the price; defaults to the user's own currency
    purchaseDate: date(),
    warrantyEnds: date(),
    // A picture of the product. Set only by the server (never sent by the app); may stay empty.
    imageUrl: text(),
    ...timestamps,
  },
  (t) => [index().on(t.userId, t.createdAt)]
)

// The purchase bill file, stored on ImageKit. May belong to a warranty card, or not.
export const bills = pgTable(
  "bills",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // At most one bill per card (unique). Null = not linked yet; any number of bills can be null.
    warrantyCardId: uuid()
      .unique()
      .references(() => warrantyCards.id, { onDelete: "set null" }),
    url: text().notNull(),
    fileId: text().notNull(), // ImageKit's id for the file, to delete it with the bill
    name: text().notNull(), // the original file name, e.g. "tv-invoice.pdf"
    size: integer().notNull(), // bytes
    mimeType: text().notNull(), // an image/* type or application/pdf
    ...timestamps,
  },
  (t) => [index().on(t.userId, t.createdAt)]
)

// What people say about the app. Anyone can leave one; userId is set only when signed in.
export const testimonials = pgTable(
  "testimonials",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid().references(() => users.id, { onDelete: "set null" }),
    name: text().notNull(),
    avatarColor: text().notNull(), // chosen by the writer, one of AVATAR_COLORS
    description: text().notNull(),
    ...timestamps,
  },
  // One note per person. (Rows with no owner, like the demo ones, can be many: NULLs don't clash.)
  (t) => [index().on(t.createdAt), unique().on(t.userId)]
)

// Something to be reminded about: a warranty ending (made by the server) or the user's own.
export const reminders = pgTable(
  "reminders",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // The thing it's about. Null for a general reminder; deleted with the thing.
    warrantyCardId: uuid().references(() => warrantyCards.id, { onDelete: "cascade" }),
    title: text().notNull(),
    kind: text({ enum: ["warranty", "service"] }).notNull(),
    due: date().notNull(),
    done: boolean().notNull().default(false),
    paused: boolean().notNull().default(false), // stays in the list, no nudges
    ...timestamps,
  },
  // One "warranty ends" reminder per thing; their own (service) ones can be many.
  (t) => [
    index().on(t.userId, t.due),
    uniqueIndex("reminders_one_warranty_per_card").on(t.warrantyCardId).where(sql`${t.kind} = 'warranty'`),
  ]
)

// One email for a reminder, scheduled on Resend for 9 AM IST on sendOn (see email.service.js).
// Unique per reminder and day, so the same email is never scheduled twice. Deleted with the reminder.
export const reminderEmails = pgTable(
  "reminder_emails",
  {
    id: uuid().primaryKey().defaultRandom(),
    reminderId: uuid()
      .notNull()
      .references(() => reminders.id, { onDelete: "cascade" }),
    sendOn: date().notNull(),
    resendId: text(), // Resend's id, to cancel it; null only for a moment while it's being scheduled
    createdAt: timestamp({ withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [unique().on(t.reminderId, t.sendOn)]
)

// A repair or service that already happened to a thing (a thing can have any number). Deleted with the thing.
export const repairs = pgTable(
  "repairs",
  {
    id: uuid().primaryKey().defaultRandom(),
    userId: uuid()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    warrantyCardId: uuid()
      .notNull()
      .references(() => warrantyCards.id, { onDelete: "cascade" }),
    content: text().notNull(), // e.g. "Gas refill and cleaning"
    cost: numeric({ precision: 12, scale: 2, mode: "number" }),
    currency: text().notNull().default("INR"), // of the cost; defaults to the user's own currency
    ...timestamps,
  },
  (t) => [index().on(t.warrantyCardId, t.createdAt)]
)
