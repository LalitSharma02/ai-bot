import { setDefaultAutoSelectFamilyAttemptTimeout } from "node:net"

import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import * as schema from "./schema"

const connectionString = process.env.DATABASE_URL
if (!connectionString) {
  throw new Error("DATABASE_URL is not set")
}

// Node tries each of the database's IPv4/IPv6 addresses for only 250ms by
// default. A TCP connect to the database region can take longer than that, so
// every attempt times out and the query fails with an AggregateError. Give
// each address time to answer.
setDefaultAutoSelectFamilyAttemptTimeout(2000)

// Reuse one pool across hot reloads in development.
const globalForDb = globalThis as unknown as { pgPool?: Pool }

const pool = globalForDb.pgPool ?? new Pool({ connectionString })
if (process.env.NODE_ENV !== "production") globalForDb.pgPool = pool

export const db = drizzle({ client: pool, schema })
