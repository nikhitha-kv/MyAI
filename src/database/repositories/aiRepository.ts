import { desc, eq } from 'drizzle-orm';

import { getDb } from '@/database/client';
import { aiConversations, aiMemory, aiMessages } from '@/database/schema';
import { AIConversation, AIMemoryItem, AIMessageRecord } from '@/types';

export async function getOrCreateDefaultConversation(): Promise<AIConversation> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(aiConversations)
    .orderBy(desc(aiConversations.updatedAt))
    .limit(1);

  if (rows[0]) {
    return rows[0];
  }

  const now = new Date().toISOString();
  const res = await db
    .insert(aiConversations)
    .values({
      title: 'MyAI Companion',
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  return res[0]!;
}

export async function listConversationMessages(
  conversationId: number,
  limit = 40
): Promise<AIMessageRecord[]> {
  const db = await getDb();
  const rows = await db
    .select()
    .from(aiMessages)
    .where(eq(aiMessages.conversationId, conversationId))
    .orderBy(desc(aiMessages.id))
    .limit(limit);

  return rows.reverse().map((r) => ({
    id: r.id,
    conversationId: r.conversationId,
    role: r.role as AIMessageRecord['role'],
    content: r.content,
    intent: r.intent ?? null,
    actionPayload: r.actionPayload ?? null,
    actionStatus: (r.actionStatus as AIMessageRecord['actionStatus']) ?? 'none',
    isOffline: r.isOffline === 1,
    createdAt: r.createdAt,
  }));
}

export async function appendAIMessage(input: {
  conversationId: number;
  role: 'user' | 'assistant' | 'system';
  content: string;
  intent?: string | null;
  actionPayload?: string | null;
  actionStatus?: AIMessageRecord['actionStatus'];
  isOffline?: boolean;
}): Promise<AIMessageRecord> {
  const db = await getDb();
  const now = new Date().toISOString();

  const inserted = await db
    .insert(aiMessages)
    .values({
      conversationId: input.conversationId,
      role: input.role,
      content: input.content,
      intent: input.intent ?? null,
      actionPayload: input.actionPayload ?? null,
      actionStatus: input.actionStatus ?? 'none',
      isOffline: input.isOffline ? 1 : 0,
      createdAt: now,
    })
    .returning();

  await db
    .update(aiConversations)
    .set({ updatedAt: now })
    .where(eq(aiConversations.id, input.conversationId));

  const row = inserted[0]!;
  return {
    id: row.id,
    conversationId: row.conversationId,
    role: row.role as AIMessageRecord['role'],
    content: row.content,
    intent: row.intent ?? null,
    actionPayload: row.actionPayload ?? null,
    actionStatus: (row.actionStatus as AIMessageRecord['actionStatus']) ?? 'none',
    isOffline: row.isOffline === 1,
    createdAt: row.createdAt,
  };
}

export async function updateAIMessageActionStatus(
  messageId: number,
  actionStatus: AIMessageRecord['actionStatus']
): Promise<void> {
  const db = await getDb();
  await db
    .update(aiMessages)
    .set({ actionStatus })
    .where(eq(aiMessages.id, messageId));
}

export async function clearConversationMessages(conversationId: number): Promise<void> {
  const db = await getDb();
  await db.delete(aiMessages).where(eq(aiMessages.conversationId, conversationId));
}

export async function upsertAIMemory(
  memoryKey: string,
  memoryValue: string,
  category: AIMemoryItem['category'] = 'note'
): Promise<void> {
  const db = await getDb();
  const now = new Date().toISOString();
  const existing = await db
    .select()
    .from(aiMemory)
    .where(eq(aiMemory.memoryKey, memoryKey))
    .limit(1);

  if (existing[0]) {
    await db
      .update(aiMemory)
      .set({ memoryValue, category, updatedAt: now })
      .where(eq(aiMemory.id, existing[0].id));
  } else {
    await db.insert(aiMemory).values({
      memoryKey,
      memoryValue,
      category,
      updatedAt: now,
    });
  }
}

export async function listAIMemory(): Promise<AIMemoryItem[]> {
  const db = await getDb();
  const rows = await db.select().from(aiMemory).orderBy(desc(aiMemory.updatedAt));
  return rows.map((r) => ({
    id: r.id,
    memoryKey: r.memoryKey,
    memoryValue: r.memoryValue,
    category: (r.category as AIMemoryItem['category']) ?? 'note',
    updatedAt: r.updatedAt,
  }));
}
