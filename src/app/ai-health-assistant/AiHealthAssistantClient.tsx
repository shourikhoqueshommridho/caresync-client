"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Bot,
  Building2,
  Clock,
  Info,
  Loader2,
  MessageSquarePlus,
  PhoneCall,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  User,
} from "lucide-react";
import Footer from "@/components/Footer";
import Navbar from "@/components/Navbar";
import {
  AI_ASSISTANT_MAX_MESSAGE_LENGTH,
  AI_ASSISTANT_MAX_MESSAGES,
  sendAiHealthAssistantMessage,
  type AiAssistantMessagePayload,
} from "@/lib/ai-health-assistant";
import { routes } from "@/lib/routes";
import {
  AI_ASSISTANT_API_ENDPOINT,
  EMERGENCY_NUMBER,
  MEDICAL_DISCLAIMER,
  QUICK_ACTIONS,
  SAFETY_GUIDELINES,
  SUGGESTED_QUESTIONS,
  type ChatMessage,
  type ConversationSession,
  type QuickActionCard,
} from "./assistant-data";
import AssistantMarkdown from "./AssistantMarkdown";

function createId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function formatTime(date: Date): string {
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

const INITIAL_SESSION_ID = "session-initial";

const INITIAL_SESSION: ConversationSession = {
  id: INITIAL_SESSION_ID,
  title: "New conversation",
  createdAt: "Now",
  messages: [],
};

function createSession(): ConversationSession {
  return {
    id: createId("session"),
    title: "New conversation",
    createdAt: formatTime(new Date()),
    messages: [],
  };
}

function renderQuickActionIcon(iconKey: QuickActionCard["iconKey"]) {
  switch (iconKey) {
    case "search":
      return <Search className="h-4 w-4 text-primary" aria-hidden="true" />;
    case "building":
      return <Building2 className="h-4 w-4 text-primary" aria-hidden="true" />;
    case "phone":
      return <PhoneCall className="h-4 w-4 text-primary" aria-hidden="true" />;
  }
}

export default function AiHealthAssistantClient() {
  const [sessions, setSessions] = useState<ConversationSession[]>([INITIAL_SESSION]);
  const [activeSessionId, setActiveSessionId] = useState<string>(INITIAL_SESSION_ID);
  const [inputValue, setInputValue] = useState<string>("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [apiStatus, setApiStatus] = useState<"ready" | "connected" | "not-configured">("ready");

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const isMountedRef = useRef<boolean>(true);
  const requestSeqRef = useRef<number>(0);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const resolvedActiveSessionId = activeSessionId || sessions[0]?.id || INITIAL_SESSION_ID;
  const activeSession =
    sessions.find((session) => session.id === resolvedActiveSessionId) ?? sessions[0];
  const messages = activeSession?.messages ?? [];

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages.length, isLoading]);

  const updateSessionMessages = (
    targetSessionId: string,
    updater: (current: ChatMessage[]) => ChatMessage[],
    titleOverride?: string,
    createdAtOverride?: string,
  ) => {
    setSessions((prev) =>
      prev.map((session) => {
        if (session.id !== targetSessionId) return session;
        return {
          ...session,
          title: titleOverride ?? session.title,
          createdAt: createdAtOverride ?? session.createdAt,
          messages: updater(session.messages),
        };
      }),
    );
  };

  const dispatchAssistantRequest = async (
    targetSessionId: string,
    payloadMessages: AiAssistantMessagePayload[],
    retryPrompt: string,
    removeSystemMessageId?: string,
  ) => {
    const requestId = ++requestSeqRef.current;
    setIsLoading(true);
    setInputError(null);

    if (removeSystemMessageId) {
      updateSessionMessages(targetSessionId, (current) =>
        current.filter((msg) => msg.id !== removeSystemMessageId),
      );
    }

    try {
      const result = await sendAiHealthAssistantMessage(payloadMessages);

      if (!isMountedRef.current || requestId !== requestSeqRef.current) {
        return;
      }

      if (!result.ok) {
        if (result.status === 404 || result.status === 501 || result.code === "AI_NOT_CONFIGURED") {
          setApiStatus("not-configured");
        }

        const noticeMessage: ChatMessage = {
          id: createId("system"),
          role: "system",
          status:
            result.code === "AI_NOT_CONFIGURED" || result.status === 503
              ? "not-configured"
              : "error",
          timestamp: formatTime(new Date()),
          content: result.message,
          retryPrompt,
        };
        updateSessionMessages(targetSessionId, (current) => [...current, noticeMessage]);
        return;
      }

      setApiStatus("connected");
      const assistantMessage: ChatMessage = {
        id: createId("assistant"),
        role: "assistant",
        content: result.data.reply,
        disclaimer: result.data.disclaimer || MEDICAL_DISCLAIMER,
        isEmergency: result.data.isEmergency,
        timestamp: formatTime(new Date()),
        status: "sent",
      };
      updateSessionMessages(targetSessionId, (current) => [...current, assistantMessage]);
    } finally {
      if (isMountedRef.current && requestId === requestSeqRef.current) {
        setIsLoading(false);
        textareaRef.current?.focus();
      }
    }
  };

  const handleSendMessage = async (rawText: string) => {
    if (isLoading || !activeSession) return;

    const trimmed = rawText.trim();
    if (!trimmed) {
      setInputError("Please enter a health question before sending.");
      return;
    }

    if (trimmed.length > AI_ASSISTANT_MAX_MESSAGE_LENGTH) {
      setInputError(`Please keep each message under ${AI_ASSISTANT_MAX_MESSAGE_LENGTH} characters.`);
      return;
    }

    const conversationHistory: AiAssistantMessagePayload[] = activeSession.messages
      .filter((msg): msg is ChatMessage & { role: "user" | "assistant" } => {
        return msg.role === "user" || msg.role === "assistant";
      })
      .map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

    if (conversationHistory.length >= AI_ASSISTANT_MAX_MESSAGES) {
      setInputError(
        `This session reached the ${AI_ASSISTANT_MAX_MESSAGES}-message limit. Click New Chat to continue.`,
      );
      return;
    }

    const targetSessionId = activeSession.id;
    const isFirstMessage = activeSession.messages.length === 0;
    const sentAt = formatTime(new Date());
    const nextTitle = isFirstMessage
      ? trimmed.length > 38
        ? `${trimmed.slice(0, 38)}...`
        : trimmed
      : activeSession.title;

    const userMessage: ChatMessage = {
      id: createId("user"),
      role: "user",
      content: trimmed,
      timestamp: sentAt,
      status: "sent",
    };

    const payloadMessages: AiAssistantMessagePayload[] = [
      ...conversationHistory,
      { role: "user", content: trimmed },
    ];

    updateSessionMessages(
      targetSessionId,
      (current) => [...current, userMessage],
      nextTitle,
      isFirstMessage ? sentAt : undefined,
    );
    setInputValue("");
    setInputError(null);

    await dispatchAssistantRequest(targetSessionId, payloadMessages, trimmed);
  };

  const handleRetryMessage = async (systemMessage: ChatMessage) => {
    if (isLoading || !activeSession || !systemMessage.retryPrompt) return;

    const priorMessages: AiAssistantMessagePayload[] = activeSession.messages
      .filter((msg): msg is ChatMessage & { role: "user" | "assistant" } => {
        return msg.role === "user" || msg.role === "assistant";
      })
      .map((msg) => ({
        role: msg.role,
        content: msg.content,
      }));

    // Ensure the failed prompt is the final user message without duplicating it.
    const lastMessage = priorMessages[priorMessages.length - 1];
    const payloadMessages =
      lastMessage && lastMessage.role === "user" && lastMessage.content === systemMessage.retryPrompt
        ? priorMessages
        : [...priorMessages, { role: "user" as const, content: systemMessage.retryPrompt }];

    await dispatchAssistantRequest(
      activeSession.id,
      payloadMessages,
      systemMessage.retryPrompt,
      systemMessage.id,
    );
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void handleSendMessage(inputValue);
  };

  const handleKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      void handleSendMessage(inputValue);
    }
  };

  const handleNewConversation = () => {
    requestSeqRef.current += 1;
    const freshSession = createSession();
    setSessions((prev) => [freshSession, ...prev]);
    setActiveSessionId(freshSession.id);
    setInputValue("");
    setInputError(null);
    setIsLoading(false);
    textareaRef.current?.focus();
  };

  const handleClearConversation = () => {
    if (!activeSession) return;
    requestSeqRef.current += 1;
    updateSessionMessages(activeSession.id, () => [], "New conversation");
    setInputValue("");
    setInputError(null);
    setIsLoading(false);
    textareaRef.current?.focus();
  };

  const statusBadgeText =
    apiStatus === "connected"
      ? "AI Connected"
      : apiStatus === "not-configured"
        ? "Service Not Configured"
        : "Gemini-Powered";

  const statusSubtitleText =
    apiStatus === "connected"
      ? "Connected to CareSync AI service"
      : apiStatus === "not-configured"
        ? "Configure GEMINI_API_KEY on the backend to enable live replies"
        : "Session-based health education powered by CareSync AI";

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f8ff] text-navy">
      <Navbar activeHref={routes.hero} />

      <main className="flex-1">
        {/* Hero / Assistant Introduction */}
        <section className="hero-gradient relative overflow-hidden border-b border-[#dbe7ff]">
          <div className="mx-auto grid max-w-[1400px] items-center gap-8 px-5 py-10 sm:px-8 lg:grid-cols-[1.25fr_0.75fr] lg:px-12 lg:py-12">
            <div className="space-y-4">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#c9dbff] bg-white/90 px-3.5 py-1.5 text-xs font-bold text-primary shadow-sm">
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>CareSync AI Health Assistant</span>
                <span className="h-1 w-1 rounded-full bg-primary/40" aria-hidden="true" />
                <span className="text-slate-ink">{statusBadgeText}</span>
              </div>

              <h1 className="text-balance text-3xl font-extrabold tracking-tight text-navy-deep sm:text-4xl lg:text-[42px] lg:leading-[1.12]">
                Ask General Health Questions with Confidence
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-ink sm:text-[15px]">
                Explore everyday health education, understand common symptoms, and learn which
                specialist may be right for your next visit. Designed to complement—never
                replace—qualified medical care.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-navy">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-[#dbe7ff]">
                  <ShieldCheck className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  General Health Education
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-[#dbe7ff]">
                  <Bot className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Session-Based Chat UI
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1.5 shadow-sm ring-1 ring-[#dbe7ff]">
                  <Clock className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                  Quick Specialist Navigation
                </span>
              </div>
            </div>

            <div className="hidden items-center justify-end lg:flex">
              <div className="soft-card relative flex items-center gap-4 overflow-hidden p-4">
                <div className="relative h-28 w-28 shrink-0 overflow-hidden rounded-2xl bg-[#eaf2ff] ring-1 ring-[#d0e1ff]">
                  <Image
                    src="/images/hero-doctor.png"
                    alt="CareSync healthcare professional illustration"
                    fill
                    sizes="112px"
                    className="object-cover object-top"
                  />
                </div>
                <div className="space-y-1.5 pr-2">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-primary">
                    Patient Guidance
                  </p>
                  <p className="text-sm font-bold text-navy-deep">
                    Secure server-side AI integration
                  </p>
                  <p className="text-xs leading-relaxed text-slate-ink">
                    Requests are routed through{" "}
                    <code className="rounded bg-[#eef4ff] px-1.5 py-0.5 text-[11px] font-semibold text-navy">
                      {AI_ASSISTANT_API_ENDPOINT}
                    </code>{" "}
                    so provider keys stay strictly on the server.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Visible Medical Disclaimer Banner */}
        <section className="mx-auto max-w-[1400px] px-5 pt-6 sm:px-8 lg:px-12">
          <div
            role="note"
            className="flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3.5 text-amber-950 shadow-sm sm:flex-row sm:items-start sm:justify-between"
          >
            <div className="flex items-start gap-3">
              <ShieldAlert
                className="mt-0.5 h-5 w-5 shrink-0 text-amber-700"
                aria-hidden="true"
              />
              <div className="space-y-0.5 text-xs leading-relaxed sm:text-[13px]">
                <p className="font-bold text-amber-950">Medical Disclaimer</p>
                <p>{MEDICAL_DISCLAIMER}</p>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-1.5 rounded-xl bg-amber-100 px-3 py-1.5 text-xs font-bold text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Emergency: Call {EMERGENCY_NUMBER}</span>
            </div>
          </div>
        </section>

        {/* Main Workspace: Chat + Info Sidebar */}
        <section className="mx-auto max-w-[1400px] px-5 py-6 sm:px-8 lg:px-12 lg:py-8">
          <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Chat Column */}
            <div className="card-surface flex min-h-[620px] flex-col overflow-hidden">
              {/* Chat Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e3ecff] bg-white px-5 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#eef4ff] text-primary ring-1 ring-[#d3e2ff]">
                    <Bot className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-sm font-extrabold text-navy-deep sm:text-base">
                      Health Education Chat
                    </h2>
                    <p className="text-xs font-medium text-slate-ink">{statusSubtitleText}</p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleNewConversation}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#d5e3ff] bg-[#f4f8ff] px-3 py-2 text-xs font-bold text-navy transition-colors hover:bg-[#e7f0ff]"
                  >
                    <MessageSquarePlus className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
                    <span>New Chat</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClearConversation}
                    disabled={messages.length === 0 || isLoading}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-[#e3ecff] bg-white px-3 py-2 text-xs font-bold text-slate-ink transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Clear</span>
                  </button>
                </div>
              </div>

              {/* Conversation Body */}
              <div className="flex-1 space-y-5 overflow-y-auto bg-[#fafcff] px-5 py-6">
                {messages.length === 0 ? (
                  <div className="mx-auto flex max-w-2xl flex-col items-center justify-center py-6 text-center">
                    <span className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#eaf2ff] text-primary shadow-sm ring-1 ring-[#cfe0ff]">
                      <Sparkles className="h-7 w-7" aria-hidden="true" />
                    </span>
                    <h3 className="text-lg font-extrabold text-navy-deep sm:text-xl">
                      How can I help with your health question today?
                    </h3>
                    <p className="mt-2 max-w-lg text-xs leading-relaxed text-slate-ink sm:text-sm">
                      Choose a suggested question below or type your own question. Conversations
                      stay strictly in this browser session and reset when you reload the page.
                    </p>

                    <div className="mt-6 grid w-full gap-3 text-left sm:grid-cols-2">
                      {SUGGESTED_QUESTIONS.map((item) => (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => void handleSendMessage(item.question)}
                          disabled={isLoading}
                          className="group flex cursor-pointer flex-col gap-1.5 rounded-2xl border border-[#dce7ff] bg-white p-4 shadow-sm transition-all hover:border-primary/40 hover:bg-[#f4f8ff] hover:shadow-md disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-primary">
                            {item.category}
                          </span>
                          <span className="text-xs font-bold leading-snug text-navy-deep sm:text-[13px]">
                            {item.question}
                          </span>
                          <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-slate-ink group-hover:text-primary">
                            Ask question
                            <ArrowRight
                              className="h-3 w-3 transition-transform group-hover:translate-x-0.5"
                              aria-hidden="true"
                            />
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {messages.map((message) => {
                      const isUser = message.role === "user";
                      const isSystem = message.role === "system";
                      const isEmergency = Boolean(message.isEmergency);

                      if (isSystem) {
                        return (
                          <div key={message.id} className="flex justify-center">
                            <div className="max-w-xl rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-xs leading-relaxed text-amber-950">
                              <div className="flex items-start gap-2.5">
                                <Info
                                  className="mt-0.5 h-4 w-4 shrink-0 text-amber-700"
                                  aria-hidden="true"
                                />
                                <div className="space-y-1.5">
                                  <p className="font-bold text-amber-950">
                                    {message.status === "not-configured"
                                      ? "AI Service Unavailable"
                                      : "Could Not Get Response"}
                                  </p>
                                  <p className="text-amber-900/90">{message.content}</p>
                                  <div className="flex flex-wrap items-center gap-3 pt-0.5">
                                    {message.retryPrompt && (
                                      <button
                                        type="button"
                                        onClick={() => void handleRetryMessage(message)}
                                        disabled={isLoading}
                                        className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-amber-300 bg-white px-2.5 py-1 text-[11px] font-bold text-amber-900 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-60"
                                      >
                                        <RotateCcw className="h-3 w-3" aria-hidden="true" />
                                        Retry
                                      </button>
                                    )}
                                    <span className="text-[10px] font-medium text-amber-900/70">
                                      {message.timestamp}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          </div>
                        );
                      }

                      return (
                        <div
                          key={message.id}
                          className={`flex items-start gap-3 ${isUser ? "justify-end" : "justify-start"}`}
                        >
                          {!isUser && (
                            <span
                              className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-xl ring-1 ${
                                isEmergency
                                  ? "bg-red-100 text-red-700 ring-red-200"
                                  : "bg-[#eaf2ff] text-primary ring-[#d3e2ff]"
                              }`}
                            >
                              {isEmergency ? (
                                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                              ) : (
                                <Bot className="h-4 w-4" aria-hidden="true" />
                              )}
                            </span>
                          )}

                          <div
                            className={`max-w-[82%] rounded-2xl px-4 py-3 text-xs leading-relaxed shadow-sm sm:text-[13px] ${
                              isUser
                                ? "rounded-tr-sm bg-primary text-white"
                                : isEmergency
                                  ? "rounded-tl-sm border border-red-200 bg-red-50 text-red-950"
                                  : "rounded-tl-sm border border-[#dbe7ff] bg-white text-navy-deep"
                            }`}
                          >
                            {isEmergency && (
                              <p className="mb-1.5 text-[11px] font-extrabold uppercase tracking-wider text-red-700">
                                Urgent Emergency Guidance — Call {EMERGENCY_NUMBER}
                              </p>
                            )}
                            {isUser ? (
                              <p className="whitespace-pre-wrap">{message.content}</p>
                            ) : (
                              <AssistantMarkdown
                                content={message.content}
                                isEmergency={isEmergency}
                              />
                            )}
                            {message.disclaimer && !isUser && (
                              <p
                                className={`mt-2 border-t pt-2 text-[11px] ${
                                  isEmergency
                                    ? "border-red-200 text-red-900/80"
                                    : "border-[#e8efff] text-slate-ink"
                                }`}
                              >
                                {message.disclaimer}
                              </p>
                            )}
                            <p
                              className={`mt-1.5 text-[10px] font-medium ${
                                isUser
                                  ? "text-white/80"
                                  : isEmergency
                                    ? "text-red-900/70"
                                    : "text-slate-ink/75"
                              }`}
                            >
                              {message.timestamp}
                            </p>
                          </div>

                          {isUser && (
                            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-navy text-white">
                              <User className="h-4 w-4" aria-hidden="true" />
                            </span>
                          )}
                        </div>
                      );
                    })}

                    {isLoading && (
                      <div className="flex items-start gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#eaf2ff] text-primary ring-1 ring-[#d3e2ff]">
                          <Bot className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="inline-flex items-center gap-2 rounded-2xl rounded-tl-sm border border-[#dbe7ff] bg-white px-4 py-3 text-xs font-semibold text-slate-ink shadow-sm">
                          <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden="true" />
                          <span>Thinking...</span>
                        </div>
                      </div>
                    )}
                    <div ref={messagesEndRef} />
                  </div>
                )}
              </div>

              {/* Input Area */}
              <form
                onSubmit={handleSubmit}
                className="border-t border-[#e3ecff] bg-white px-4 py-4 sm:px-5"
              >
                <div className="flex items-end gap-3 rounded-2xl border border-[#cfdfff] bg-[#f8fbff] p-2.5 focus-within:border-primary focus-within:bg-white focus-within:ring-2 focus-within:ring-primary/15">
                  <label htmlFor="health-assistant-input" className="sr-only">
                    Ask a general health question
                  </label>
                  <textarea
                    ref={textareaRef}
                    id="health-assistant-input"
                    rows={1}
                    maxLength={AI_ASSISTANT_MAX_MESSAGE_LENGTH}
                    value={inputValue}
                    onChange={(event) => {
                      setInputValue(event.target.value);
                      if (inputError) setInputError(null);
                    }}
                    onKeyDown={handleKeyDown}
                    placeholder="Ask a general health question (Enter to send, Shift+Enter for new line)..."
                    disabled={isLoading}
                    className="max-h-32 min-h-[40px] flex-1 resize-none bg-transparent px-2 py-2 text-xs text-navy-deep placeholder:text-slate-ink/60 focus:outline-none disabled:opacity-60 sm:text-sm"
                  />
                  <button
                    type="submit"
                    disabled={!inputValue.trim() || isLoading}
                    aria-label="Send message"
                    className="inline-flex h-10 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-xl bg-primary px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#084cd1] disabled:cursor-not-allowed disabled:bg-[#9bb9f5]"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    ) : (
                      <Send className="h-4 w-4" aria-hidden="true" />
                    )}
                    <span className="hidden sm:inline">Send</span>
                  </button>
                </div>
                {inputError && (
                  <p role="alert" className="mt-2 text-center text-[11px] font-semibold text-red-700">
                    {inputError}
                  </p>
                )}
                <p className="mt-2 text-center text-[11px] text-slate-ink">
                  For educational information only. In an emergency, call{" "}
                  <strong className="font-bold text-navy-deep">{EMERGENCY_NUMBER}</strong> or visit
                  the nearest hospital.
                </p>
              </form>
            </div>

            {/* Sidebar Info Panels */}
            <aside className="space-y-5">
              {/* Session History */}
              <div className="card-surface p-5">
                <div className="mb-3 flex items-center justify-between">
                  <h2 className="text-sm font-extrabold text-navy-deep">Session History</h2>
                  <span className="rounded-full bg-[#eef4ff] px-2.5 py-0.5 text-[11px] font-bold text-primary">
                    {sessions.length}
                  </span>
                </div>
                <div className="max-h-44 space-y-2 overflow-y-auto pr-1">
                  {sessions.map((session) => {
                    const isActive = session.id === activeSession?.id;
                    return (
                      <button
                        key={session.id}
                        type="button"
                        onClick={() => {
                          setActiveSessionId(session.id);
                          setInputError(null);
                        }}
                        className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border px-3 py-2.5 text-left transition-colors ${
                          isActive
                            ? "border-primary/40 bg-[#eef4ff] text-navy-deep"
                            : "border-[#e6eeff] bg-white text-slate-ink hover:bg-[#f6f9ff]"
                        }`}
                      >
                        <span className="truncate text-xs font-bold">{session.title}</span>
                        <span className="shrink-0 text-[10px] font-semibold text-slate-ink/75">
                          {session.createdAt}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-slate-ink">
                  Conversations are kept only in this browser session and reset on page reload.
                </p>
              </div>

              {/* Emergency Guidance */}
              <div className="rounded-2xl border border-red-200 bg-red-50/90 p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-red-100 text-red-700">
                    <AlertTriangle className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div className="space-y-1.5">
                    <h2 className="text-sm font-extrabold text-red-900">Need Urgent Help?</h2>
                    <p className="text-xs leading-relaxed text-red-900/85">
                      For chest pain, difficulty breathing, severe bleeding, or sudden confusion,
                      do not wait for chat responses. Call local emergency services immediately.
                    </p>
                    <p className="pt-1 text-xs font-extrabold text-red-800">
                      Emergency (Bangladesh): {EMERGENCY_NUMBER}
                    </p>
                  </div>
                </div>
              </div>

              {/* Safety Guidelines */}
              <div className="card-surface p-5">
                <div className="mb-3 flex items-center gap-2">
                  <ShieldCheck className="h-4 w-4 text-primary" aria-hidden="true" />
                  <h2 className="text-sm font-extrabold text-navy-deep">Safety Guidelines</h2>
                </div>
                <ul className="space-y-3">
                  {SAFETY_GUIDELINES.map((guideline) => (
                    <li key={guideline.id} className="space-y-0.5 text-xs">
                      <p className="font-bold text-navy-deep">{guideline.title}</p>
                      <p className="leading-relaxed text-slate-ink">{guideline.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quick Care Actions */}
              <div className="card-surface p-5">
                <h2 className="mb-3 text-sm font-extrabold text-navy-deep">Explore CareSync</h2>
                <div className="space-y-2.5">
                  {QUICK_ACTIONS.map((action) => (
                    <Link
                      key={action.id}
                      href={action.href}
                      className="group flex items-start gap-3 rounded-xl border border-[#e3ecff] bg-[#f9fbff] p-3 transition-colors hover:border-primary/40 hover:bg-[#eef4ff]"
                    >
                      <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-[#dbe7ff]">
                        {renderQuickActionIcon(action.iconKey)}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-extrabold text-navy-deep group-hover:text-primary">
                          {action.title}
                        </p>
                        <p className="mt-0.5 text-[11px] leading-snug text-slate-ink">
                          {action.description}
                        </p>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}
