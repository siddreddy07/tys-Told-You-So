/** Currencies people can pick, with the country whose flag shows next to each. */
export const currencies = [
  { code: "INR", country: "IN", name: "Indian rupee" },
  { code: "USD", country: "US", name: "US dollar" },
  { code: "EUR", country: "EU", name: "Euro" },
  { code: "GBP", country: "GB", name: "British pound" },
  { code: "AED", country: "AE", name: "UAE dirham" },
  { code: "SAR", country: "SA", name: "Saudi riyal" },
  { code: "QAR", country: "QA", name: "Qatari riyal" },
  { code: "KWD", country: "KW", name: "Kuwaiti dinar" },
  { code: "OMR", country: "OM", name: "Omani rial" },
  { code: "BHD", country: "BH", name: "Bahraini dinar" },
  { code: "SGD", country: "SG", name: "Singapore dollar" },
  { code: "MYR", country: "MY", name: "Malaysian ringgit" },
  { code: "THB", country: "TH", name: "Thai baht" },
  { code: "IDR", country: "ID", name: "Indonesian rupiah" },
  { code: "PHP", country: "PH", name: "Philippine peso" },
  { code: "BDT", country: "BD", name: "Bangladeshi taka" },
  { code: "LKR", country: "LK", name: "Sri Lankan rupee" },
  { code: "NPR", country: "NP", name: "Nepalese rupee" },
  { code: "PKR", country: "PK", name: "Pakistani rupee" },
  { code: "JPY", country: "JP", name: "Japanese yen" },
  { code: "CNY", country: "CN", name: "Chinese yuan" },
  { code: "HKD", country: "HK", name: "Hong Kong dollar" },
  { code: "KRW", country: "KR", name: "South Korean won" },
  { code: "AUD", country: "AU", name: "Australian dollar" },
  { code: "NZD", country: "NZ", name: "New Zealand dollar" },
  { code: "CAD", country: "CA", name: "Canadian dollar" },
  { code: "CHF", country: "CH", name: "Swiss franc" },
  { code: "SEK", country: "SE", name: "Swedish krona" },
  { code: "NOK", country: "NO", name: "Norwegian krone" },
  { code: "DKK", country: "DK", name: "Danish krone" },
  { code: "ZAR", country: "ZA", name: "South African rand" },
  { code: "NGN", country: "NG", name: "Nigerian naira" },
  { code: "KES", country: "KE", name: "Kenyan shilling" },
  { code: "EGP", country: "EG", name: "Egyptian pound" },
  { code: "BRL", country: "BR", name: "Brazilian real" },
  { code: "MXN", country: "MX", name: "Mexican peso" },
  { code: "TRY", country: "TR", name: "Turkish lira" },
  { code: "RUB", country: "RU", name: "Russian ruble" },
] as const

export const DEFAULT_CURRENCY = "INR"

/** "₹29,990", "$40", "€12.50": the amount in its own currency. */
export function formatMoney(amount: number, currency = DEFAULT_CURRENCY) {
  try {
    return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en", {
      style: "currency",
      currency,
      maximumFractionDigits: 2,
      minimumFractionDigits: 0,
    }).format(amount)
  } catch {
    return `${currency} ${amount}` // a code the browser doesn't know
  }
}

// Countries that use the euro (the list above shows one EU flag for them).
const EURO_COUNTRIES = [
  "AT",
  "BE",
  "HR",
  "CY",
  "EE",
  "FI",
  "FR",
  "DE",
  "GR",
  "IE",
  "IT",
  "LV",
  "LT",
  "LU",
  "MT",
  "NL",
  "PT",
  "SK",
  "SI",
  "ES",
]

// Time zone → country, for the countries in the list (and the euro ones).
const TIME_ZONE_COUNTRY: Record<string, string> = {
  "Asia/Kolkata": "IN",
  "Asia/Calcutta": "IN",
  "Asia/Dubai": "AE",
  "Asia/Riyadh": "SA",
  "Asia/Qatar": "QA",
  "Asia/Kuwait": "KW",
  "Asia/Muscat": "OM",
  "Asia/Bahrain": "BH",
  "Asia/Singapore": "SG",
  "Asia/Kuala_Lumpur": "MY",
  "Asia/Bangkok": "TH",
  "Asia/Jakarta": "ID",
  "Asia/Manila": "PH",
  "Asia/Dhaka": "BD",
  "Asia/Colombo": "LK",
  "Asia/Kathmandu": "NP",
  "Asia/Katmandu": "NP",
  "Asia/Karachi": "PK",
  "Asia/Tokyo": "JP",
  "Asia/Shanghai": "CN",
  "Asia/Hong_Kong": "HK",
  "Asia/Seoul": "KR",
  "Europe/London": "GB",
  "Europe/Zurich": "CH",
  "Europe/Stockholm": "SE",
  "Europe/Oslo": "NO",
  "Europe/Copenhagen": "DK",
  "Europe/Istanbul": "TR",
  "Europe/Moscow": "RU",
  "Europe/Berlin": "DE",
  "Europe/Paris": "FR",
  "Europe/Madrid": "ES",
  "Europe/Rome": "IT",
  "Europe/Amsterdam": "NL",
  "Europe/Brussels": "BE",
  "Europe/Vienna": "AT",
  "Europe/Dublin": "IE",
  "Europe/Lisbon": "PT",
  "Europe/Helsinki": "FI",
  "Europe/Athens": "GR",
  "Africa/Johannesburg": "ZA",
  "Africa/Lagos": "NG",
  "Africa/Nairobi": "KE",
  "Africa/Cairo": "EG",
  "America/Sao_Paulo": "BR",
  "America/Mexico_City": "MX",
  "Australia/Sydney": "AU",
  "Australia/Melbourne": "AU",
  "Australia/Brisbane": "AU",
  "Australia/Perth": "AU",
  "Australia/Adelaide": "AU",
  "Pacific/Auckland": "NZ",
  "America/Toronto": "CA",
  "America/Vancouver": "CA",
  "America/Edmonton": "CA",
  "America/Winnipeg": "CA",
  "America/Halifax": "CA",
}

function currencyOf(region: string) {
  if (EURO_COUNTRIES.includes(region)) return "EUR"
  return currencies.find((c) => c.country === region)?.code
}

/**
 * The user's currency, guessed from where their computer says they are:
 * first its time zone (Asia/Kolkata → INR), then its language region
 * (en-IN → INR). No permission popup, no network. INR when unknown.
 * US time zones are left to the language region, since many zones share them.
 */
export function detectCurrency(): string {
  try {
    const zone = Intl.DateTimeFormat().resolvedOptions().timeZone
    const fromZone = TIME_ZONE_COUNTRY[zone]
    if (fromZone) return currencyOf(fromZone) ?? DEFAULT_CURRENCY

    const region = navigator.languages
      .map((tag) => new Intl.Locale(tag).maximize().region)
      .find(Boolean)
    return (region && currencyOf(region)) || DEFAULT_CURRENCY
  } catch {
    return DEFAULT_CURRENCY
  }
}

/** The currency to start prices in: the one the user saved, else the guess from their location. */
export function currencyOrGuess(saved: string | null | undefined) {
  return saved ?? detectCurrency()
}
