import LlamaCloud from "@llamaindex/llama-cloud"

// LlamaParse reads bill PDFs into text. Null until LLAMAPARSE_API_KEY is set in server/.env.
export const llamaParse = process.env.LLAMAPARSE_API_KEY
  ? new LlamaCloud({ apiKey: process.env.LLAMAPARSE_API_KEY })
  : null

// How every document is parsed.
export const parseOptions = {
  tier: "agentic",
  version: "latest",
  expand: ["markdown_full"],
}
