import { env } from "@/lib/env";

interface OpenRouterMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

interface OpenRouterResponse {
  choices?: Array<{ message?: { content?: string } }>;
}

async function callOpenRouter(
  model: string,
  messages: OpenRouterMessage[],
  maxTokens = 500
): Promise<string | null> {
  if (!env.openRouterApiKey) {
    return null;
  }

  const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${env.openRouterApiKey}`,
      "Content-Type": "application/json",
      "HTTP-Referer": env.appUrl,
      "X-Title": "PenPal"
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.4,
      max_tokens: maxTokens
    })
  });

  if (!response.ok) {
    return null;
  }

  const payload = (await response.json()) as OpenRouterResponse;
  const content = payload.choices?.[0]?.message?.content?.trim();
  return content || null;
}

export async function requestChat(messages: OpenRouterMessage[]): Promise<string | null> {
  return callOpenRouter(env.openRouterChatModel, messages, 700);
}

export async function requestCompletion(prefixText: string): Promise<string | null> {
  const completion = await callOpenRouter(
    env.openRouterCompletionModel,
    [
      {
        role: "system",
        content: "Complete the user's text in under 18 words. Return only the continuation text."
      },
      {
        role: "user",
        content: prefixText
      }
    ],
    60
  );

  return completion;
}

export async function requestRewrite(
  selection: string,
  instruction: string,
  documentContext?: string
): Promise<string | null> {
  const normalizedContext = documentContext?.trim() ?? "";
  const contextExcerpt =
    normalizedContext.length > 6000 ? `${normalizedContext.slice(0, 6000)}\n\n...[snip]` : normalizedContext;

  const rewrite = await callOpenRouter(
    env.openRouterChatModel,
    [
      {
        role: "system",
        content:
          "You are an editorial assistant. Rewrite the user's selection while preserving intent and tone. Return only rewritten text."
      },
      {
        role: "user",
        content: [
          `Instruction: ${instruction}`,
          "",
          "Selection:",
          selection,
          "",
          contextExcerpt ? `Document context:\n${contextExcerpt}` : ""
        ]
          .filter(Boolean)
          .join("\n")
      }
    ],
    250
  );

  return rewrite;
}
