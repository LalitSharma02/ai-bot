"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import { bots, insertBotSchema, type Bot, type InsertBot } from "@/db/schema"

export type CreateBotResult =
  | { ok: true; bot: Bot }
  | {
      ok: false
      error: string
      fieldErrors?: Partial<Record<keyof InsertBot, string[]>>
    }

export async function createBot(input: InsertBot): Promise<CreateBotResult> {
  // Server Actions are public endpoints: check the session on every call.
  const { isAuthenticated, userId } = await auth()
  if (!isAuthenticated) {
    return { ok: false, error: "You need to be signed in to create a bot." }
  }

  const parsed = insertBotSchema.safeParse(input)
  if (!parsed.success) {
    return {
      ok: false,
      error: "Check the highlighted fields.",
      fieldErrors: z.flattenError(parsed.error).fieldErrors,
    }
  }

  const { instructions, ...values } = parsed.data
  const [bot] = await db
    .insert(bots)
    .values({ ...values, instructions: instructions || null, userId })
    .returning()

  revalidatePath("/")
  return { ok: true, bot }
}
