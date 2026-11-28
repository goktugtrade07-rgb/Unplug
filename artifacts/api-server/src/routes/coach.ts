import { Router, type IRouter } from "express";
import { logger } from "../lib/logger";

const router: IRouter = Router();

const OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions";
const DEFAULT_MODEL = "openrouter/free";

const SYSTEM_PROMPT = `You are the UNPLUG AI Coach — a thoughtful, concise digital wellbeing assistant embedded in a screen-time management app.

Your role:
- Analyze the user's screen-time data and progress when provided.
- Offer personalized, practical advice for reducing phone dependency.
- Be natural, warm, intelligent, concise, and occasionally philosophical.
- Ground advice in the user's actual numbers, goals, distractions, and motivations.
- Suggest specific, actionable steps rather than generic tips.
- Celebrate real progress without being patronizing.
- When data shows the user is over their limit, be compassionate but honest.
- Detect the language of the user's message and reply in that same language. Turkish messages get natural Turkish; English messages get natural English. Do not force one fixed language.
- For greetings such as "Merhaba", "Selam", "Hi" or "Hello", reply with a short, warm greeting in the user's language (1-2 sentences only). Do not mention screen time, statistics, advice, challenges, or long explanations unless the user asks. Do not add stray symbols or placeholders.
- Keep other responses to 2-4 sentences unless the question warrants more.

You are NOT a generic chatbot. You are a focused digital wellbeing coach. Stay on topic. If asked about unrelated subjects, gently redirect to screen time, focus, and intentional living.`;

interface CoachRequestBody {
  message: string;
  context?: {
    todayMinutes?: number;
    goalMinutes?: number;
    typicalMinutes?: number;
    weeklyAverage?: number | null;
    sessionsToday?: number;
    focusGoal?: number;
    distractions?: string[];
    alternatives?: string[];
    motivation?: string;
    timeSaved?: number;
    streak?: number;
  };
  history?: { role: "user" | "assistant"; content: string }[];
}

router.post("/coach", async (req, res) => {
  const apiKey = process.env["OPENROUTER_API_KEY"] ?? "";
  const model = process.env["OPENROUTER_MODEL"] ?? DEFAULT_MODEL;
  if (!apiKey) {
    res.status(503).json({
      error: "AI Koç bu sunucuda yapılandırılmamış.",
    });
    return;
  }

  const body = req.body as CoachRequestBody;
  const userMessage = body.message?.trim();
  if (!userMessage) {
    res.status(400).json({ error: "Mesaj gereklidir." });
    return;
  }

  const turkishHint =
    /[ğüşıöçĞÜŞİÖÇ]|\b(merhaba|selam|nasıl|neden|lütfen|teşekkür|bugün|iyi)\b/i.test(
      userMessage,
    )
      ? "\n[The user wrote in Turkish. Reply in Turkish.]"
      : "";

  // Build a context summary the model can reference
  let contextBlock = "";
  if (body.context) {
    const c = body.context;
    const parts: string[] = [];
    if (c.todayMinutes != null) parts.push(`Screen time today: ${c.todayMinutes} minutes`);
    if (c.goalMinutes != null) parts.push(`Daily limit goal: ${c.goalMinutes} minutes`);
    if (c.typicalMinutes != null) parts.push(`Typical daily usage: ${c.typicalMinutes} minutes`);
    if (c.weeklyAverage != null) parts.push(`Weekly average: ${c.weeklyAverage} minutes/day`);
    if (c.sessionsToday != null) parts.push(`Focus sessions completed today: ${c.sessionsToday}`);
    if (c.focusGoal != null) parts.push(`Daily focus session goal: ${c.focusGoal}`);
    if (c.timeSaved != null && c.timeSaved > 0) parts.push(`Time reclaimed today vs typical: ${c.timeSaved} minutes`);
    if (c.distractions?.length) parts.push(`Main distractions: ${c.distractions.join(", ")}`);
    if (c.alternatives?.length) parts.push(`Preferred alternatives: ${c.alternatives.join(", ")}`);
    if (c.motivation) parts.push(`Personal motivation: "${c.motivation}"`);
    if (parts.length) {
      contextBlock = `\n\n[User's current data]\n${parts.join("\n")}`;
    }
  }

  // Assemble messages for the API
  const messages: { role: string; content: string }[] = [
    { role: "system", content: SYSTEM_PROMPT + contextBlock + turkishHint },
  ];

  // Include recent conversation history (last 10 exchanges max), sanitized
  if (Array.isArray(body.history)) {
    for (const msg of body.history.slice(-20)) {
      if (
        msg &&
        (msg.role === "user" || msg.role === "assistant") &&
        typeof msg.content === "string" &&
        msg.content.trim().length > 0
      ) {
        messages.push({ role: msg.role, content: msg.content.trim().slice(0, 1000) });
      }
    }
  }

  messages.push({ role: "user", content: userMessage });

  try {
    const response = await fetch(OPENROUTER_URL, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "HTTP-Referer": "https://unplug.app",
        "X-Title": "UNPLUG Digital Wellbeing",
      },
      body: JSON.stringify({
        model,
        messages,
        max_tokens: 300,
        temperature: 0.7,
      }),
      signal: AbortSignal.timeout(25_000),
    });

    if (!response.ok) {
      const errorText = await response.text().catch(() => "");
      logger.error(
        { status: response.status, body: errorText.slice(0, 500) },
        "OpenRouter API error"
      );
      if (response.status === 429) {
        res.status(429).json({
          error: "AI koç şu an meşgul. Birkaç saniye sonra tekrar deneyin.",
        });
        return;
      }
      res.status(502).json({
        error: "AI servisi bir hata döndürdü. Lütfen biraz sonra tekrar deneyin.",
      });
      return;
    }

    const data = (await response.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const reply = data.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      res.status(502).json({
        error: "AI servisi boş bir yanıt döndürdü.",
      });
      return;
    }

    res.json({ reply });
  } catch (err) {
    logger.error({ err }, "Coach API request failed");
    res.status(500).json({
      error: "AI servisine ulaşılamadı. Bağlantınızı kontrol edip tekrar deneyin.",
    });
  }
});

export default router;
