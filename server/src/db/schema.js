import { boolean, date, index, integer, numeric, pgSchema, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core"

// Neon Auth owns this table. Declared only so our tables can reference user ids;
// drizzle-kit never touches it (drizzle.config.js filters to "public").
const neonAuth = pgSchema("neon_auth")
export const users = neonAuth.table("user", {
  id: uuid().primaryKey(),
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
  // Pro plan: more reminders (5 a month instead of one at a time). Set by the server only.
  isPro: boolean().notNull().default(false),
  ...timestamps,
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
  (t) => [index().on(t.createdAt)]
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
  (t) => [index().on(t.userId, t.due)]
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
