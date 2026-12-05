import { llamaParse, parseOptions } from "../config/llama-parse.js"

/** Reads a bill PDF from its public URL and returns its contents as markdown (keeps the bill's tables). */
export async function parseDocument(url) {
  if (!llamaParse) throw new Error("LLAMAPARSE_API_KEY isn't set in server/.env")

  // LlamaParse fetches the URL itself, waits for the job, and throws if it fails.
  const result = await llamaParse.parsing.parse({ source_url: url, ...parseOptions })
  return result.markdown_full ?? ""
}
