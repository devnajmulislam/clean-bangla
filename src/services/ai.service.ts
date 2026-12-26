const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api/v1";

export interface AiChatMessage {
  role: "user" | "assistant";
  content: string;
}

export async function sendWasteAssistantMessage(
  message: string,
  history: AiChatMessage[] = [],
): Promise<{ reply: string; model: string }> {
  const response = await fetch(`${API_BASE_URL}/ai/chat`, {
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
