import { index, pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { createInsertSchema } from "drizzle-zod"
import { nanoid } from "nanoid"
import type { z } from "zod"

export const bots = pgTable(
  "bots",
  {
    id: text("id")
      .primaryKey()
      .$defaultFn(() => nanoid()),
    // Third-party (Clerk) user ID of the owner.
    userId: text("user_id").notNull(),
    name: text("name").notNull(),
    // Seed for the bot's generated face.
    avatar: text("avatar")
      .notNull()
      .$defaultFn(() => nanoid()),
    // What the bot is for, in a phrase.
    job: text("job").notNull(),
    // How it should go about the job.
    instructions: text("instructions"),
    // Third-party sandbox ID, created lazily.
    sandboxId: text("sandbox_id"),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [index("bots_user_id_idx").on(t.userId)]
)

export type Bot = typeof bots.$inferSelect
export type NewBot = typeof bots.$inferInsert

// Fields a user fills in to create a bot. The owner, sandbox and timestamps
// are set on the server, never by the client.
export const insertBotSchema = createInsertSchema(bots, {
  name: (s) =>
    s
      .trim()
      .min(1, "Give your bot a name.")
      .max(50, "Keep it under 50 characters."),
  avatar: (s) => s.min(1),
  job: (s) =>
    s
      .trim()
      .min(1, "Say what the bot is for.")
      .max(100, "Keep it under 100 characters."),
  instructions: (s) => s.trim().max(2000, "Keep it under 2000 characters."),
}).omit({ id: true, userId: true, sandboxId: true, createdAt: true })

export type InsertBot = z.infer<typeof insertBotSchema>
