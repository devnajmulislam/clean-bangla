import { buildApiUrl } from "@/services/api";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function sendWasteAssistantMessage(
  message: string,
  history: AiChatMessage[] = [],
): Promise<{ reply: string; model: string }> {
  const response = await fetch(buildApiUrl("/ai/chat"), {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      message,
      history: history.slice(-10),
    }),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    message?: string;
    data?: { reply: string; model: string };
  };

  if (!response.ok || !payload.data) {
    throw new Error(
      payload.message ?? "AI Waste Assistant is temporarily unavailable.",
    );
  }

  return payload.data;
}
