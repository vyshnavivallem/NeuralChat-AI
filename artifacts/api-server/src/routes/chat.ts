import { Router, type IRouter } from "express";
import { and, asc, desc, eq, sql } from "drizzle-orm";
import {
  CreateConversationBody,
  GetConversationParams,
  UpdateConversationParams,
  UpdateConversationBody,
  DeleteConversationParams,
  SendMessageParams,
  SendMessageBody,
} from "@workspace/api-zod";
import { db, conversations, messages } from "@workspace/db";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  PERSONALITIES,
  PERSONALITY_LIST,
  isPersonalityId,
  type PersonalityId,
} from "../lib/personalities";

const router: IRouter = Router();

// All chat routes require authentication
router.use((_req, res, next) => {
  if (!_req.isAuthenticated()) {
    res.status(401).json({ error: "Unauthorized" });
    return;
  }
  next();
});

// GET /chat/personalities — public-ish but still behind auth to avoid leaking structure
router.get("/personalities", (_req, res) => {
  const data = PERSONALITY_LIST.map((p) => ({
    id: p.id,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
  }));
  res.json(data);
});

// GET /chat/conversations
router.get("/conversations", async (req, res) => {
  if (!req.isAuthenticated()) return;
  const userId = req.user.id;

  const rows = await db
    .select({
      id: conversations.id,
      title: conversations.title,
      personality: conversations.personality,
      createdAt: conversations.createdAt,
      updatedAt: conversations.updatedAt,
      messageCount: sql<number>`COALESCE((SELECT COUNT(*)::int FROM ${messages} WHERE ${messages.conversationId} = ${conversations.id}), 0)`,
      lastMessagePreview: sql<
        string | null
      >`(SELECT content FROM ${messages} WHERE ${messages.conversationId} = ${conversations.id} ORDER BY ${messages.createdAt} DESC LIMIT 1)`,
    })
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .orderBy(desc(conversations.updatedAt));

  const result = rows.map((r) => ({
    ...r,
    personality: r.personality as PersonalityId,
    lastMessagePreview:
      r.lastMessagePreview && r.lastMessagePreview.length > 120
        ? `${r.lastMessagePreview.slice(0, 120)}…`
        : r.lastMessagePreview,
  }));

  res.json(result);
});

// POST /chat/conversations
router.post("/conversations", async (req, res) => {
  if (!req.isAuthenticated()) return;
  const userId = req.user.id;

  const body = CreateConversationBody.parse(req.body);
  const personality = body.personality as PersonalityId;
  const definition = PERSONALITIES[personality];
  const title = body.title?.trim() || `New chat with ${definition.name}`;

  const [created] = await db
    .insert(conversations)
    .values({ userId, title, personality })
    .returning();

  if (!created) {
    res.status(500).json({ error: "Failed to create conversation" });
    return;
  }

  res.json({
    id: created.id,
    title: created.title,
    personality: created.personality as PersonalityId,
    createdAt: created.createdAt,
    updatedAt: created.updatedAt,
    messageCount: 0,
    lastMessagePreview: null,
  });
});

// GET /chat/conversations/:id
router.get("/conversations/:id", async (req, res) => {
  if (!req.isAuthenticated()) return;
  const userId = req.user.id;

  const { id } = GetConversationParams.parse(req.params);

  const [convo] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .limit(1);

  if (!convo) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const msgs = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  res.json({
    id: convo.id,
    title: convo.title,
    personality: convo.personality as PersonalityId,
    createdAt: convo.createdAt,
    updatedAt: convo.updatedAt,
    messages: msgs.map((m) => ({
      id: m.id,
      conversationId: m.conversationId,
      role: m.role as "user" | "assistant",
      content: m.content,
      createdAt: m.createdAt,
    })),
  });
});

// PATCH /chat/conversations/:id
router.patch("/conversations/:id", async (req, res) => {
  if (!req.isAuthenticated()) return;
  const userId = req.user.id;

  const { id } = UpdateConversationParams.parse(req.params);
  const body = UpdateConversationBody.parse(req.body);

  const update: Partial<{
    title: string;
    personality: string;
    updatedAt: Date;
  }> = { updatedAt: new Date() };
  if (body.title !== undefined) update.title = body.title;
  if (body.personality !== undefined) update.personality = body.personality;

  const [updated] = await db
    .update(conversations)
    .set(update)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .returning();

  if (!updated) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  res.json({
    id: updated.id,
    title: updated.title,
    personality: updated.personality as PersonalityId,
    createdAt: updated.createdAt,
    updatedAt: updated.updatedAt,
    messageCount: 0,
    lastMessagePreview: null,
  });
});

// DELETE /chat/conversations/:id
router.delete("/conversations/:id", async (req, res) => {
  if (!req.isAuthenticated()) return;
  const userId = req.user.id;

  const { id } = DeleteConversationParams.parse(req.params);
  await db
    .delete(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  res.json({ success: true });
});

// POST /chat/conversations/:id/messages
router.post("/conversations/:id/messages", async (req, res) => {
  if (!req.isAuthenticated()) return;
  const userId = req.user.id;

  const { id } = SendMessageParams.parse(req.params);
  const body = SendMessageBody.parse(req.body);

  const [convo] = await db
    .select()
    .from(conversations)
    .where(and(eq(conversations.id, id), eq(conversations.userId, userId)))
    .limit(1);

  if (!convo) {
    res.status(404).json({ error: "Conversation not found" });
    return;
  }

  const personality = isPersonalityId(convo.personality)
    ? convo.personality
    : "friend";
  const definition = PERSONALITIES[personality];

  const [userMessage] = await db
    .insert(messages)
    .values({ conversationId: id, role: "user", content: body.content })
    .returning();

  if (!userMessage) {
    res.status(500).json({ error: "Failed to save message" });
    return;
  }

  const history = await db
    .select()
    .from(messages)
    .where(eq(messages.conversationId, id))
    .orderBy(asc(messages.createdAt));

  const recent = history.slice(-30);

  let assistantContent = "";
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: definition.systemPrompt },
        ...recent.map((m) => ({
          role: m.role as "user" | "assistant",
          content: m.content,
        })),
      ],
    });
    assistantContent =
      completion.choices[0]?.message?.content?.trim() ||
      "I'm not sure how to respond to that — could you try rephrasing?";
  } catch (err) {
    req.log.error({ err }, "OpenAI completion failed");
    assistantContent =
      "I ran into a problem reaching the AI service. Please try again in a moment.";
  }

  const [assistantMessage] = await db
    .insert(messages)
    .values({ conversationId: id, role: "assistant", content: assistantContent })
    .returning();

  const isFirstUserMessage =
    history.filter((m) => m.role === "user").length === 1;
  if (convo.title.startsWith("New chat with ") && isFirstUserMessage) {
    const newTitle =
      body.content.length > 60
        ? `${body.content.slice(0, 60).trim()}…`
        : body.content.trim();
    await db
      .update(conversations)
      .set({ title: newTitle, updatedAt: new Date() })
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  } else {
    await db
      .update(conversations)
      .set({ updatedAt: new Date() })
      .where(and(eq(conversations.id, id), eq(conversations.userId, userId)));
  }

  if (!assistantMessage) {
    res.status(500).json({ error: "Failed to save assistant message" });
    return;
  }

  res.json({
    userMessage: {
      id: userMessage.id,
      conversationId: userMessage.conversationId,
      role: "user" as const,
      content: userMessage.content,
      createdAt: userMessage.createdAt,
    },
    assistantMessage: {
      id: assistantMessage.id,
      conversationId: assistantMessage.conversationId,
      role: "assistant" as const,
      content: assistantMessage.content,
      createdAt: assistantMessage.createdAt,
    },
  });
});

// GET /chat/stats — scoped to the authenticated user
router.get("/stats", async (req, res) => {
  if (!req.isAuthenticated()) return;
  const userId = req.user.id;

  const [convoStats] = await db
    .select({ total: sql<number>`COUNT(*)::int` })
    .from(conversations)
    .where(eq(conversations.userId, userId));

  const [msgStats] = await db
    .select({
      total: sql<number>`COUNT(*)::int`,
      userMessages: sql<number>`COUNT(*) FILTER (WHERE ${messages.role} = 'user')::int`,
      assistantMessages: sql<number>`COUNT(*) FILTER (WHERE ${messages.role} = 'assistant')::int`,
    })
    .from(messages)
    .innerJoin(conversations, eq(messages.conversationId, conversations.id))
    .where(eq(conversations.userId, userId));

  const personalityRows = await db
    .select({
      personality: conversations.personality,
      count: sql<number>`COUNT(*)::int`,
    })
    .from(conversations)
    .where(eq(conversations.userId, userId))
    .groupBy(conversations.personality);

  const counts = new Map<PersonalityId, number>();
  for (const row of personalityRows) {
    if (isPersonalityId(row.personality)) {
      counts.set(row.personality, row.count);
    }
  }

  const byPersonality = (Object.keys(PERSONALITIES) as PersonalityId[]).map(
    (id) => ({ personality: id, count: counts.get(id) ?? 0 }),
  );

  res.json({
    totalConversations: convoStats?.total ?? 0,
    totalMessages: msgStats?.total ?? 0,
    userMessages: msgStats?.userMessages ?? 0,
    assistantMessages: msgStats?.assistantMessages ?? 0,
    byPersonality,
  });
});

export default router;
