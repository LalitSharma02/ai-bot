import { loadEnvConfig } from "@next/env"
import { defineConfig } from "drizzle-kit"

loadEnvConfig(process.cwd())

// drizzle-kit push uses the direct (unpooled) connection; the app uses the pooled one.
const url = process.env.DATABASE_URL_UNPOOLED
if (!url) {
  throw new Error("DATABASE_URL_UNPOOLED is not set")
}

export default defineConfig({
  schema: "./db/schema.ts",
  dialect: "postgresql",
  dbCredentials: { url },
})
