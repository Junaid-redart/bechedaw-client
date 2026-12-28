"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { authenticatedApiRequest } from "@/lib/authenticated-api";
import { formatPrice } from "./listing-card";

interface AssistantRecommendation {
  id: string;
  href: string;
  title: string;
  price: number;
  condition: string;
  location: string;
  category: string;
  sellerName: string;
}

interface AssistantMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  recommendations?: AssistantRecommendation[];
  categorySuggestions?: Array<{ id: string; name: string }>;
}

const suggestedQuestions = [
  "How do I become a seller?",
  "How do reviews work?",
  "Find a used camera under BDT 20,000",
];

export function ShoppingAssistant() {
  const [messages, setMessages] = useState<AssistantMessage[]>([]);
  const [input, setInput] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState("");

  async function sendMessage(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const message = input.trim();
    if (message.length < 2 || isSending) {
      return;
    }

    const history = messages.slice(-8).map(({ role, content }) => ({ role, content }));
    const userMessage: AssistantMessage = {
      id: globalThis.crypto.randomUUID(),
      role: "user",
      content: message,
    };
    setMessages((current) => [...current, userMessage]);
    setInput("");
    setIsSending(true);
    setError("");

    try {
      const result = await authenticatedApiRequest<{
        answer: string;
        recommendations: AssistantRecommendation[];
        categorySuggestions: Array<{ id: string; name: string }>;
      }>("/assistant", {
        method: "POST",
        body: JSON.stringify({ message, history }),
      });
      setMessages((current) => [...current, {
        id: globalThis.crypto.randomUUID(),
        role: "assistant",
        content: result.answer,
        recommendations: result.recommendations,
        categorySuggestions: result.categorySuggestions,
      }]);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "The assistant could not respond. Please try again.");
    } finally {
      setIsSending(false);
    }
  }

  return (
    <section aria-label="Bechedaw shopping assistant" className="assistant-workspace">
      <header className="assistant-heading">
        <p className="eyebrow">Bechedaw Assistant</p>
        <h2>Find your next good thing.</h2>
        <p>Ask about buying, selling, payments, reviews, or real listings on Bechedaw.</p>
      </header>

      <div aria-live="polite" className="assistant-conversation">
        {messages.length === 0 ? (
          <div className="assistant-welcome">
            <p>Hi! I can help you navigate Bechedaw or look for eligible marketplace listings.</p>
            <div className="assistant-suggestions">
              {suggestedQuestions.map((question) => (
                <button key={question} onClick={() => setInput(question)} type="button">{question}</button>
              ))}
            </div>
          </div>
        ) : messages.map((message) => (
          <article className={`assistant-message assistant-message-${message.role}`} key={message.id}>
            <p>{message.content}</p>
            {message.recommendations?.length ? (
              <div className="assistant-recommendations">
                {message.recommendations.map((listing) => (
                  <Link className="assistant-listing" href={listing.href} key={listing.id}>
                    <span className="assistant-listing-heading">
                      <strong>{listing.title}</strong>
                      <strong>{formatPrice(listing.price)}</strong>
                    </span>
                    <small>{listing.category} · {listing.condition} · {listing.location}</small>
                    <small>Seller: {listing.sellerName}</small>
                  </Link>
                ))}
              </div>
            ) : null}
            {message.categorySuggestions?.length ? (
              <nav aria-label="Suggested active categories" className="assistant-category-suggestions">
                {message.categorySuggestions.map((category) => (
                  <Link href={`/categories/${category.id}`} key={category.id}>{category.name}</Link>
                ))}
              </nav>
            ) : null}
          </article>
        ))}
        {isSending ? <p className="assistant-pending" role="status">Finding a helpful answer…</p> : null}
      </div>

      {error ? <p className="assistant-error" role="alert">{error}</p> : null}

      <form className="assistant-form" onSubmit={sendMessage}>
        <label htmlFor="assistant-message">Your question</label>
        <textarea
          id="assistant-message"
          maxLength={500}
          onChange={(event) => setInput(event.target.value)}
          placeholder="Ask a question or describe what you are looking for"
          rows={3}
          value={input}
        />
        <div className="assistant-form-footer">
          <small>{input.length}/500 · Never share card details or passwords.</small>
          <button className="market-action market-action-primary" disabled={isSending || input.trim().length < 2} type="submit">
            {isSending ? "Sending…" : "Send"}
          </button>
        </div>
      </form>
    </section>
  );
}
