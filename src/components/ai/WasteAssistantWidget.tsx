"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import {
  Bot,
  Loader2,
  MessageCircle,
  RotateCcw,
  Send,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import {
  sendWasteAssistantMessage,
  type AiChatMessage,
} from "@/services/ai.service";

interface ChatEntry {
  id: string;
  role: "user" | "assistant";
  content: string;
  isError?: boolean;
  retryMessage?: string;
}

const SUGGESTED_QUESTIONS = [
  "Which waste categories does CleanBangla accept?",
  "How do I separate plastic and organic waste?",
  "How does pickup, payment, and recycling work?",
  "What items are not accepted for pickup?",
];

const WELCOME_MESSAGE: ChatEntry = {
  id: "welcome",
  role: "assistant",
  content:
    "Hello! I am the CleanBangla Waste Assistant. Ask me about accepted waste categories, separation tips, recycling practices, or how to request a pickup.",
};

const MAX_MESSAGE_LENGTH = 1000;

export function WasteAssistantWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatEntry[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const idCounterRef = useRef(0);

  const nextId = (prefix: string) => {
    idCounterRef.current += 1;
    return `${prefix}-${idCounterRef.current}`;
  };

  useEffect(() => {
    if (isOpen) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages, isLoading, isOpen]);

  useEffect(() => {
    if (isOpen) {
      inputRef.current?.focus();
    }
  }, [isOpen]);

  const buildHistory = (entries: ChatEntry[]): AiChatMessage[] => {
    return entries
      .filter((entry) => entry.id !== "welcome" && !entry.isError)
      .slice(-10)
      .map((entry) => ({
        role: entry.role,
        content: entry.content,
      }));
  };

  const submitMessage = async (rawText: string) => {
    const trimmed = rawText.trim();

    if (!trimmed) {
      setValidationError("Please enter a question before sending.");
      return;
    }

    if (trimmed.length > MAX_MESSAGE_LENGTH) {
      setValidationError(
        `Message must be ${MAX_MESSAGE_LENGTH} characters or fewer.`
      );
      return;
    }

    if (isLoading) return;

    setValidationError(null);
    const userEntry: ChatEntry = {
      id: nextId("user"),
      role: "user",
      content: trimmed,
    };

    const historyForApi = buildHistory(messages);
    setMessages((prev) => [...prev, userEntry]);
    setInput("");
    setIsLoading(true);

    try {
      const result = await sendWasteAssistantMessage(trimmed, historyForApi);
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("assistant"),
          role: "assistant",
          content: result.reply,
        },
      ]);
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Unable to reach the Waste Assistant right now.";
      setMessages((prev) => [
        ...prev,
        {
          id: nextId("error"),
          role: "assistant",
          content: message,
          isError: true,
          retryMessage: trimmed,
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submitMessage(input);
  };

  const handleClearChat = () => {
    setMessages([WELCOME_MESSAGE]);
    setValidationError(null);
    setInput("");
  };

  const showSuggestions = messages.length === 1 && !isLoading;

  return (
    <div className="fixed bottom-4 right-4 z-50 flex flex-col items-end sm:bottom-6 sm:right-6">
      {isOpen && (
        <section
          aria-label="CleanBangla AI Waste Assistant"
          className="mb-3 flex h-[min(540px,calc(100vh-6rem))] w-[min(390px,calc(100vw-2rem))] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
        >
          {/* Header */}
          <div className="flex items-center justify-between bg-emerald-700 px-4 py-3 text-white">
            <div className="flex items-center gap-2.5">
              <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-600">
                <Bot className="h-4 w-4" />
              </div>
              <div>
                <h2 className="text-sm font-semibold leading-tight">
                  Waste Assistant
                </h2>
                <p className="text-[11px] text-emerald-100">
                  Recycling &amp; pickup guidance
                </p>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={handleClearChat}
                title="Clear chat"
                aria-label="Clear chat"
                className="rounded-lg p-1.5 text-emerald-100 transition hover:bg-emerald-600 hover:text-white"
              >
                <Trash2 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Close assistant"
                aria-label="Close assistant"
                className="rounded-lg p-1.5 text-emerald-100 transition hover:bg-emerald-600 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 space-y-3 overflow-y-auto bg-slate-50 px-4 py-3">
            {messages.map((entry) => {
              const isUser = entry.role === "user";
              return (
                <div
                  key={entry.id}
                  className={`flex ${isUser ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap ${
                      isUser
                        ? "rounded-br-sm bg-emerald-700 text-white"
                        : entry.isError
                          ? "rounded-bl-sm border border-red-200 bg-red-50 text-red-800"
                          : "rounded-bl-sm border border-slate-200 bg-white text-slate-800 shadow-xs"
                    }`}
                  >
                    <p>{entry.content}</p>
                    {entry.isError && entry.retryMessage && (
                      <button
                        type="button"
                        onClick={() => void submitMessage(entry.retryMessage!)}
                        disabled={isLoading}
                        className="mt-2 inline-flex items-center gap-1 rounded-md bg-red-100 px-2 py-1 text-xs font-medium text-red-800 transition hover:bg-red-200 disabled:opacity-50"
                      >
                        <RotateCcw className="h-3 w-3" />
                        Retry
                      </button>
                    )}
                  </div>
                </div>
              );
            })}

            {showSuggestions && (
              <div className="space-y-1.5 pt-1">
                <p className="flex items-center gap-1 text-xs font-medium text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-emerald-600" />
                  Suggested questions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {SUGGESTED_QUESTIONS.map((question) => (
                    <button
                      key={question}
                      type="button"
                      onClick={() => void submitMessage(question)}
                      className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-left text-xs font-medium text-emerald-800 transition hover:bg-emerald-100"
                    >
                      {question}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {isLoading && (
              <div className="flex justify-start">
                <div className="inline-flex items-center gap-2 rounded-2xl rounded-bl-sm border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-600 shadow-xs">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-600" />
                  <span>Thinking...</span>
                </div>
              </div>
            )}

            <div ref={bottomRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-slate-200 bg-white p-3"
          >
            {validationError && (
              <p className="mb-1.5 text-xs text-red-600">{validationError}</p>
            )}
            <div className="flex items-center gap-2">
              <input
                ref={inputRef}
                type="text"
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  if (validationError) setValidationError(null);
                }}
                maxLength={MAX_MESSAGE_LENGTH + 50}
                placeholder="Ask about waste, recycling, or pickup..."
                aria-label="Ask the Waste Assistant"
                className="flex-1 rounded-xl border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-600/20"
              />
              <button
                type="submit"
                disabled={isLoading}
                aria-label="Send message"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-700 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
            <p className="mt-1.5 text-right text-[10px] text-slate-400">
              {input.trim().length}/{MAX_MESSAGE_LENGTH}
            </p>
          </form>
        </section>
      )}

      {/* Floating Launcher */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label={isOpen ? "Close Waste Assistant" : "Open Waste Assistant"}
        className="inline-flex items-center gap-2 rounded-full bg-emerald-700 px-4 py-3 text-sm font-semibold text-white shadow-lg transition hover:bg-emerald-800 focus:outline-none focus:ring-2 focus:ring-emerald-600 focus:ring-offset-2"
      >
        {isOpen ? (
          <>
            <X className="h-5 w-5" />
            <span className="hidden sm:inline">Close</span>
          </>
        ) : (
          <>
            <MessageCircle className="h-5 w-5" />
            <span>Waste Assistant</span>
          </>
        )}
      </button>
    </div>
  );
}
