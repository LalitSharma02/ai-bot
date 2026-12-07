"use server"

import { auth } from "@clerk/nextjs/server"
import { revalidatePath } from "next/cache"
import { z } from "zod"

import { db } from "@/db"
import {
  bots,
  chatMembers,
  chats,
  insertBotSchema,
  type Bot,
  type Chat,
  type InsertBot,
} from "@/db/schema"

export type CreateBotResult =
  | { ok: true; bot: Bot; chat: Chat }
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

  // A new bot starts with a direct chat. All three rows are written in one
  // transaction, so a failure never leaves a bot without its chat.
  const { bot, chat } = await db.transaction(async (tx) => {
    const [bot] = await tx
      .insert(bots)
      .values({ ...values, instructions: instructions || null, userId })
      .returning()

    // Direct chats have no name of their own: they show the bot's name.
    const [chat] = await tx
      .insert(chats)
      .values({ userId, kind: "direct", name: null })
      .returning()

    await tx.insert(chatMembers).values({ chatId: chat.id, botId: bot.id })

    return { bot, chat }
  })

  revalidatePath("/")
  return { ok: true, bot, chat }
}
