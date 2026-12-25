"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Bot,
  ImageOff,
  RefreshCw,
  Send,
  Sparkles,
  User,
  X,
} from "lucide-react";
import {
  ASSISTANT_SUGGESTIONS,
  askAssistant,
  isSafeAssistantListingUrl,
} from "@/lib/assistant.js";
import { CONDITION_LABELS, formatPrice } from "@/lib/listings.js";
import { Badge } from "@/components/ui/badge.jsx";
import { Button } from "@/components/ui/button.jsx";
import { Input } from "@/components/ui/input.jsx";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card.jsx";
import { Skeleton } from "@/components/ui/skeleton.jsx";
import { Textarea } from "@/components/ui/textarea.jsx";

const MAX_MESSAGE_LENGTH = 500;

const safeListingHref = (url) => (isSafeAssistantListingUrl(url) ? url : null);

function AssistantImage({ src, alt }) {
  const [failed, setFailed] = useState(false);
  return (
    <div className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted">
      {src && !failed ? (
        <img
          src={src}
          alt={alt}
          className="h-full w-full object-cover"
          onError={() => setFailed(true)}
        />
      ) : (
        <ImageOff className="size-4 text-muted-foreground" />
      )}
    </div>
  );
}

function AssistantAnswer({ message }) {
  const listings = Array.isArray(message.listings) ? message.listings : [];

  return (
    <div className="space-y-3">
      {message.text ? (
        <p className="whitespace-pre-line text-sm leading-relaxed">{message.text}</p>
      ) : null}
      {message.error ? (
        <p role="alert" className="flex items-center gap-2 text-sm text-destructive">
          <AlertCircle className="size-4 shrink-0" />
          {message.text}
        </p>
      ) : null}
      {listings.length > 0 ? (
        <div className="grid gap-2 sm:grid-cols-2">
          {listings.map((item) => {
            const href = safeListingHref(item.url);
            return (
              <div
                key={item.id || item.url}
                className="flex h-[120px] w-[205px] items-center gap-3 rounded-lg border bg-muted/30 p-2.5"
              >
                <AssistantImage src={item.image} alt={item.title} />
                <div className="min-w-0 flex-1 space-y-1">
                  {href ? (
                    <Link
                      href={href}
                      className="block truncate text-sm font-medium hover:underline"
                    >
                      {item.title}
                    </Link>
                  ) : (
                    <span className="block truncate text-sm font-medium">{item.title}</span>
                  )}
                  <p className="text-sm font-semibold text-primary">
                    {formatPrice(item.price)}
                  </p>
                  <div className="flex flex-wrap gap-1">
                    {item.condition ? (
                      <Badge variant="outline" className="text-[10px]">
                        {CONDITION_LABELS[item.condition] || item.condition}
                      </Badge>
                    ) : null}
                    {item.location ? (
                      <span className="truncate text-[11px] text-muted-foreground">
                        {item.location}
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}

function ChatMessage({ message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser ? (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Bot className="size-4" />
        </div>
      ) : null}
      <div
        className={
          isUser
            ? "max-w-[85%] rounded-2xl bg-primary px-4 py-3 text-primary-foreground sm:max-w-[75%]"
            : "max-w-[85%] flex-1 rounded-2xl border bg-card px-4 py-3 sm:max-w-[75%]"
        }
      >
        {isUser ? (
          <p className="whitespace-pre-line text-sm">{message.text}</p>
        ) : message.loading ? (
          <div className="space-y-2" role="status" aria-label="Assistant is thinking">
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-1/2" />
          </div>
        ) : (
          <AssistantAnswer message={message} />
        )}
      </div>
      {isUser ? (
        <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
          <User className="size-4" />
        </div>
      ) : null}
    </div>
  );
}

export function ShoppingAssistant({ compact = false, onClose }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [lastQuestion, setLastQuestion] = useState("");
  const requestInFlight = useRef(false);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }, [messages, loading]);

  const sendQuestion = useCallback(async (rawText) => {
    const text = String(rawText || "").trim();
    if (loading || requestInFlight.current || text.length < 2 || text.length > MAX_MESSAGE_LENGTH) {
      return;
    }

    requestInFlight.current = true;
    setLoading(true);
    setError(null);
    setLastQuestion(text);
    setInput("");
    setMessages((current) => [
      ...current,
      { id: `user-${Date.now()}`, role: "user", text },
      { id: `assistant-${Date.now()}`, role: "assistant", text: "", loading: true },
    ]);

    try {
      const result = await askAssistant(text);
      setMessages((current) => {
        const updated = [...current];
        for (let index = updated.length - 1; index >= 0; index -= 1) {
          if (updated[index].role === "assistant" && updated[index].loading) {
            updated[index] = {
              ...updated[index],
              loading: false,
              text: result?.answer || "I could not generate an answer. Please try again.",
              listings: result?.listings || [],
            };
            break;
          }
        }
        return updated;
      });
    } catch (err) {
      const message = err.message || "Unable to reach the shopping assistant.";
      setError(message);
      setMessages((current) => {
        const updated = [...current];
        for (let index = updated.length - 1; index >= 0; index -= 1) {
          if (updated[index].role === "assistant" && updated[index].loading) {
            updated[index] = { ...updated[index], loading: false, error: true, text: message };
            break;
          }
        }
        return updated;
      });
    } finally {
      requestInFlight.current = false;
      setLoading(false);
    }
  }, [loading]);

  const handleSubmit = (event) => {
    event.preventDefault();
    void sendQuestion(input);
  };

  return (
    <Card
      id={compact ? "floating-shopping-assistant" : undefined}
      role={compact ? "dialog" : undefined}
      aria-label={compact ? "Bechedaw Assistant" : undefined}
      className={
        compact
          ? "flex h-[min(70vh,32rem)] w-[min(23rem,calc(100vw-2rem))] flex-col gap-0 overflow-hidden rounded-2xl border bg-card py-0 shadow-2xl"
          : "flex h-[min(75vh,42rem)] min-h-[30rem] flex-col overflow-hidden py-0"
      }
    >
      <CardHeader
        className={
          compact
            ? "flex items-center justify-between gap-3 bg-primary px-4 py-3 text-primary-foreground"
            : "border-b py-4"
        }
      >
        <div className="min-w-0 space-y-0.5">
          <CardTitle className={compact ? "text-sm font-semibold" : "flex items-center gap-2 text-lg"}>
            {!compact ? <Sparkles className="size-5 text-primary" /> : null}
            {compact ? "Bechedaw Assistant" : "AI Shopping Assistant"}
          </CardTitle>
          <CardDescription className={compact ? "text-xs text-primary-foreground/85" : undefined}>
            {compact
              ? "Here to help you find a good thing"
              : "Ask about products on Bechedaw. Answers use only real, approved marketplace listings."}
          </CardDescription>
        </div>
        {compact ? (
          <Button
            type="button"
            variant="ghost"
            size="icon"
            className="size-8 shrink-0 text-primary-foreground hover:bg-white/15 hover:text-primary-foreground"
            onClick={onClose}
            aria-label="Close assistant"
          >
            <X className="size-4" />
          </Button>
        ) : null}
      </CardHeader>

      <CardContent
        className={
          compact
            ? "flex min-h-0 flex-1 flex-col gap-0 p-0"
            : "flex min-h-0 flex-1 flex-col gap-4 p-4 sm:p-6"
        }
      >
        <div
          className={
            compact
              ? "flex min-h-0 flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
              : "flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto pr-1"
          }
        >
          {messages.length === 0 ? (
            compact ? (
              <div className="mr-auto max-w-[92%] rounded-2xl bg-muted px-3 py-3 text-sm leading-relaxed" role="status">
                Hi there! Looking for something special? Tell me what you need and I’ll help you find it.
              </div>
            ) : (
              <div className="m-auto max-w-lg space-y-5 text-center" role="status">
                <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  <Sparkles className="size-6" />
                </div>
                <div className="space-y-1">
                  <h2 className="text-lg font-semibold">What are you looking for?</h2>
                  <p className="text-sm text-muted-foreground">
                    Describe what you need, your budget, or a location. I will recommend actual
                    listings with their real prices and links.
                  </p>
                </div>
                <div className="flex flex-wrap justify-center gap-2">
                  {ASSISTANT_SUGGESTIONS.map((suggestion) => (
                    <Button
                      key={suggestion}
                      type="button"
                      variant="outline"
                      size="sm"
                      disabled={loading}
                      onClick={() => void sendQuestion(suggestion)}
                    >
                      {suggestion}
                    </Button>
                  ))}
                </div>
              </div>
            )
          ) : (
            messages.map((message) => <ChatMessage key={message.id} message={message} />)
          )}
          <div ref={bottomRef} />
        </div>

        {compact && messages.length === 0 ? (
          <div className="flex gap-2 overflow-x-auto border-t px-3 py-2.5">
            {["Furniture under 10,000", "Show me laptops under 1000"].map((suggestion) => (
              <Button
                key={suggestion}
                type="button"
                variant="outline"
                size="sm"
                className="h-8 shrink-0 rounded-full px-3 text-xs font-normal"
                disabled={loading}
                onClick={() => void sendQuestion(suggestion)}
              >
                {suggestion}
              </Button>
            ))}
          </div>
        ) : null}

        {error && messages.length > 0 ? (
          <div className={`flex flex-wrap items-center justify-between gap-2 border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive ${compact ? "mx-3 rounded-lg" : "rounded-lg"}`}>
            <span className="flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" />
              {error}
            </span>
            {lastQuestion ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={loading}
                onClick={() => void sendQuestion(lastQuestion)}
              >
                <RefreshCw className="size-3.5" />
                Retry
              </Button>
            ) : null}
          </div>
        ) : null}

        <form
          onSubmit={handleSubmit}
          className={compact ? "border-t p-3" : "space-y-2 border-t pt-4"}
        >
          <div className={compact ? "flex items-center gap-2" : "flex items-end gap-2"}>
            {compact ? (
              <Input
                value={input}
                onChange={(event) => setInput(event.target.value)}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={loading}
                placeholder="Ask me anything..."
                aria-label="Ask the AI shopping assistant"
                className="h-11 min-w-0 flex-1"
              />
            ) : (
              <Textarea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void sendQuestion(input);
                  }
                }}
                rows={2}
                maxLength={MAX_MESSAGE_LENGTH}
                disabled={loading}
                placeholder="Ask about laptops, furniture, prices, or items near you..."
                aria-label="Ask the AI shopping assistant"
                className="resize-none"
              />
            )}
            <Button
              type="submit"
              size="icon"
              className={compact ? "size-11 shrink-0 rounded-xl bg-primary text-primary-foreground hover:bg-primary-hover" : "size-10 shrink-0"}
              disabled={loading || input.trim().length < 2}
              aria-label="Send question"
            >
              {loading ? <RefreshCw className="size-4 animate-spin" /> : <Send className="size-4" />}
            </Button>
          </div>
          {!compact ? (
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
              <span>Recommendations are grounded in approved Bechedaw listings only.</span>
              <span>{input.length}/{MAX_MESSAGE_LENGTH}</span>
            </div>
          ) : null}
        </form>
      </CardContent>
    </Card>
  );
}
