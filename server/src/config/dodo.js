import DodoPayments from "dodopayments"

// Dodo Payments takes the money for Pro. Null until DODO_PAYMENTS_API_KEY and DODO_PAYMENTS_PRODUCT_ID
// are set in server/.env: then /billing answers "not set up yet" and everything else works.
export const dodo =
  process.env.DODO_PAYMENTS_API_KEY && process.env.DODO_PAYMENTS_PRODUCT_ID
    ? new DodoPayments({
        bearerToken: process.env.DODO_PAYMENTS_API_KEY,
        // The webhook's signing secret, to check that webhooks really come from Dodo.
        webhookKey: process.env.DODO_PAYMENTS_WEBHOOK_SECRET,
        // test_mode (fake money, dodo_test_ keys) until launch; then live_mode.
        environment: process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode" ? "live_mode" : "test_mode",
      })
    : null

// The "Pro monthly" subscription product made in the Dodo dashboard (pdt_…).
export const PRO_PRODUCT_ID = process.env.DODO_PAYMENTS_PRODUCT_ID
