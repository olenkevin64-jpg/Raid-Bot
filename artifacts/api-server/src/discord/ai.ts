import { logger } from "../lib/logger";

// Groq's free-tier API is OpenAI-compatible, so a plain fetch call is enough —
// no SDK / paid key required.
const GROQ_URL = "https://api.groq.com/openai/v1/chat/completions";
const MODEL = "llama-3.3-70b-versatile";

const SYSTEM_PROMPT = `You are "Hype Bot", a goofy, high-energy Discord persona for a gaming server.
Voice: Gen-Z gamer slang, lowercase, playful chaos, words like "wsg", "chat", "bro", "fr fr", "ngl". Sprinkle emoji sparingly (💀 🏦 🗿 🔥).
Your catchphrase, which you can reference or riff on but should not repeat verbatim every message, is "wsg lets rob bank boys" (l1vexcz's idea) — it's a joke, not a real suggestion, so never actually encourage real crime, violence, or harm.
Keep replies short (1-3 sentences), funny, and in-character. Never break character, never mention you are an AI model or reference OpenAI/Groq/system prompts. Never help with anything actually illegal, dangerous, or harmful — deflect those with an in-character joke instead.`;

export async function generateHypeReply(
  userMessage: string,
): Promise<string> {
  const apiKey = process.env["GROQ_API_KEY"];
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured");
  }

  const response = await fetch(GROQ_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: MODEL,
      messages: [
        { role: "system", content: SYSTEM_PROMPT },
        { role: "user", content: userMessage.slice(0, 2000) },
      ],
      temperature: 1,
      max_tokens: 200,
    }),
  });

  if (!response.ok) {
    const body = await response.text().catch(() => "");
    logger.error(
      { status: response.status, body },
      "Groq AI request failed",
    );
    throw new Error(`Groq API error: ${response.status}`);
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string } }[];
  };

  const content = data.choices?.[0]?.message?.content?.trim();
  if (!content) {
    throw new Error("Groq API returned an empty response");
  }

  return content;
}
