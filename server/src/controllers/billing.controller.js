import { z } from "zod"

import * as billingService from "../services/billing.service.js"

function handleError(res, where, error) {
  if (error.expected) return res.status(error.status).json({ error: error.message })
  console.error(`[billing.${where}]`, error)
  return res.status(500).json({ error: "Something went wrong. Try again." })
}

/** → { url }: Dodo's payment page for Pro monthly. The app sends the user there. */
export async function checkout(req, res) {
  try {
    res.json({ url: await billingService.startCheckout(req.user) })
  } catch (error) {
    return handleError(res, "checkout", error)
  }
}

const confirmSchema = z.object({ subscriptionId: z.string().trim().min(1).max(100) })

/** { subscriptionId } from Dodo's return link → the plan ({ isPro, proUntil, proCancelled }). */
export async function confirm(req, res) {
  try {
    const body = confirmSchema.safeParse(req.body)
    if (!body.success) return res.status(400).json({ error: "We couldn't find that payment" })
    res.json(await billingService.confirmCheckout(req.user, body.data.subscriptionId))
  } catch (error) {
    return handleError(res, "confirm", error)
  }
}

/** → the plan ({ isPro, proUntil, proCancelled }): Pro stays until proUntil, then stops. */
export async function cancel(req, res) {
  try {
    res.json(await billingService.cancelPro(req.user.id))
  } catch (error) {
    return handleError(res, "cancel", error)
  }
}

/**
 * Called by Dodo, not the app. Answers 200 once handled (or already handled), 400 for a bad
 * signature, 500 if saving failed: Dodo then retries later.
 */
export async function webhook(req, res) {
  try {
    await billingService.handleWebhook(req.body.toString("utf8"), req.headers)
    res.json({ ok: true })
  } catch (error) {
    return handleError(res, "webhook", error)
  }
}
