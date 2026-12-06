import { eq } from "drizzle-orm"

import { db } from "../config/db.js"
import { dodo, PRO_PRODUCT_ID } from "../config/dodo.js"
import { APP_URL } from "../config/resend.js"
import { billingEvents, subscriptions, users } from "../db/schema.js"
import { forgetMe } from "../lib/cache.js"
import { sendProEmail } from "./email.service.js"
import { getPlan } from "./subscription.service.js"

/*
 * Paying for Pro with Dodo Payments, in three steps:
 * 1. startCheckout: the app gets a link to Dodo's payment page and opens it.
 * 2. The user pays there (UPI or card) and comes back; confirmCheckout asks Dodo and saves it
 *    at once. Dodo also sends webhooks (renewals, failed charges, cancels); handleWebhook copies
 *    the subscription's latest state into the user's row. That row is what makes them Pro.
 * 3. cancelPro: no renewal next month; they stay Pro until the month they paid for ends.
 */

function expected(status, message) {
  return Object.assign(new Error(message), { status, expected: true })
}

function needDodo() {
  if (!dodo) throw expected(503, "Payments aren't set up yet. Try again later.")
}

/** A link to Dodo's payment page for Pro monthly. After paying, Dodo sends them back to Settings. */
export async function startCheckout(user) {
  needDodo()
  if ((await getPlan(user.id)).isPro) throw expected(409, "You're already on Pro")
  const session = await dodo.checkoutSessions.create({
    product_cart: [{ product_id: PRO_PRODUCT_ID, quantity: 1 }],
    customer: { email: user.email, name: user.name || user.email },
    return_url: `${APP_URL}/settings?pro=thanks`,
    metadata: { userId: user.id }, // so the webhooks can tell whose subscription it is
  })
  return session.checkout_url
}

/**
 * One webhook from Dodo. Throws "bad signature" if it isn't really from Dodo.
 * Each event is handled once: its webhook-id is saved first, so a retry is skipped.
 */
export async function handleWebhook(rawBody, headers) {
  needDodo()
  let event
  try {
    event = dodo.webhooks.unwrap(rawBody, {
      headers: {
        "webhook-id": headers["webhook-id"],
        "webhook-signature": headers["webhook-signature"],
        "webhook-timestamp": headers["webhook-timestamp"],
      },
    })
  } catch {
    throw expected(400, "Bad signature")
  }

  const [isNew] = await db
    .insert(billingEvents)
    .values({ id: headers["webhook-id"], type: event.type })
    .onConflictDoNothing()
    .returning()
  if (!isNew) return // already handled

  try {
    // Every subscription.* event carries the whole subscription as it is now.
    if (event.type.startsWith("subscription.")) await applySubscription(event.data, event.timestamp)
  } catch (error) {
    // Forget it, so Dodo's retry is handled again instead of skipped.
    await db.delete(billingEvents).where(eq(billingEvents.id, headers["webhook-id"]))
    throw error
  }
}

/**
 * Right after paying, Dodo sends the user back with the subscription's id. We ask Dodo
 * for it directly (no waiting for the webhook, which can't reach a local server anyway)
 * and save it, if it's really this user's.
 */
export async function confirmCheckout(user, subscriptionId) {
  needDodo()
  const sub = await dodo.subscriptions.retrieve(subscriptionId).catch(() => null)
  const theirs = sub && (sub.metadata?.userId === user.id || sub.customer.email === user.email)
  if (!theirs) throw expected(404, "We couldn't find that payment")
  await applySubscription(sub, new Date().toISOString(), user.id)
  return getPlan(user.id)
}

/** Copies Dodo's subscription into the user's row, unless it's older news than what we have. */
async function applySubscription(sub, timestamp, knownUserId) {
  const userId = knownUserId ?? sub.metadata?.userId ?? (await userIdByEmail(sub.customer.email))
  if (!userId) {
    console.error("[billing] no user for subscription", sub.subscription_id)
    return
  }
  const eventAt = new Date(timestamp)
  const [current] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId))

  if (current) {
    const sameSub = current.subscriptionId === sub.subscription_id
    // An old subscription's news (e.g. it expired) must not replace a newer one; only a
    // subscription that's starting or running may take its place.
    if (!sameSub && !["active", "past_due"].includes(sub.status)) return
    // Webhooks can arrive out of order: ignore one older than what's already saved.
    if (sameSub && current.eventAt && eventAt <= current.eventAt) return
  }

  const row = {
    provider: "dodo",
    subscriptionId: sub.subscription_id,
    customerId: sub.customer.customer_id,
    status: sub.status,
    currentPeriodEnd: new Date(sub.next_billing_date),
    cancelAtPeriodEnd: sub.cancel_at_next_billing_date,
    eventAt,
  }
  await db
    .insert(subscriptions)
    .values({ userId, ...row })
    .onConflictDoUpdate({ target: subscriptions.userId, set: row })
  await forgetMe(userId)
  // Paid and running: the "You're Pro now" email (sent once per subscription).
  if (sub.status === "active") await sendProEmail(userId, sub.subscription_id)
}

async function userIdByEmail(email) {
  const [user] = await db.select({ id: users.id }).from(users).where(eq(users.email, email))
  return user?.id
}

/** Stops the renewal. They keep Pro until the end of the month they paid for. */
export async function cancelPro(userId) {
  needDodo()
  const [current] = await db.select().from(subscriptions).where(eq(subscriptions.userId, userId))
  if (current?.provider !== "dodo" || !["active", "past_due"].includes(current.status)) {
    throw expected(409, "There's no paid plan to cancel")
  }
  if (!current.cancelAtPeriodEnd) {
    await dodo.subscriptions.update(current.subscriptionId, { cancel_at_next_billing_date: true })
    await db
      .update(subscriptions)
      .set({ cancelAtPeriodEnd: true })
      .where(eq(subscriptions.userId, userId))
    await forgetMe(userId)
  }
  return getPlan(userId)
}
