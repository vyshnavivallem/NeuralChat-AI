import { Router, type IRouter } from "express";
import { z } from "zod";
import { openai } from "@workspace/integrations-openai-ai-server";
import {
  PERSONALITIES,
  PERSONALITY_LIST,
  isPersonalityId,
} from "../lib/personalities";

const router: IRouter = Router();

const SendMessageBody = z.object({
  personality: z.string(),
  history: z
    .array(
      z.object({
        role: z.enum(["user", "assistant"]),
        content: z.string(),
      }),
    )
    .default([]),
  content: z.string().min(1),
});

// GET /chat/personalities
router.get("/personalities", (_req, res) => {
  const data = PERSONALITY_LIST.map((p) => ({
    id: p.id,
    name: p.name,
    tagline: p.tagline,
    description: p.description,
  }));
  res.json(data);
});

// POST /chat/message — stateless: receives full history, returns AI reply
router.post("/message", async (req, res) => {
  const parsed = SendMessageBody.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({ error: "Invalid request body" });
    return;
  }

  const { personality, history, content } = parsed.data;
  const definition = isPersonalityId(personality)
    ? PERSONALITIES[personality]
    : PERSONALITIES.friend;

  // Cap history at last 29 exchanges to stay within token limits
  const recent = history.slice(-29);

  let assistantContent = "";
  try {
    const completion = await openai.chat.completions.create({
      model: "gpt-5.4",
      max_completion_tokens: 8192,
      messages: [
        { role: "system", content: definition.systemPrompt },
        ...recent.map((m: { role: "user" | "assistant"; content: string }) => ({ role: m.role, content: m.content })),
        { role: "user", content },
      ],
    });
    assistantContent =
      completion.choices[0]?.message?.content?.trim() ||
      "I'm not sure how to respond to that — could you try rephrasing?";
  } catch (err) {
    req.log.error({ err }, "OpenAI completion failed");
    res
      .status(500)
      .json({ error: "AI service unavailable. Please try again." });
    return;
  }

  res.json({ content: assistantContent });
});

export default router;
