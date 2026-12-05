import { createGroq } from "@ai-sdk/groq"

// Groq through the Vercel AI SDK. Null until GROQ_API_KEY is set in server/.env.
const groq = process.env.GROQ_API_KEY ? createGroq({ apiKey: process.env.GROQ_API_KEY }) : null

// The model that reads bill text and pulls out the product details.
export const textModel = groq?.("llama-3.3-70b-versatile") ?? null
