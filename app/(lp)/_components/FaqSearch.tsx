"use client";

import { useState } from "react";
import { SearchIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// A real search box for the FAQ that is also a declarative WebMCP tool: the
// toolname / tooldescription / toolparamdescription attributes let an AI agent
// in the browser fill and submit it. It filters the server-rendered FAQ
// items ([data-faq-item] <details>) in place and opens the matches. With
// JavaScript off it does nothing, and every answer is still in the HTML.

declare module "react" {
  interface FormHTMLAttributes<T> extends HTMLAttributes<T> {
    toolname?: string;
    tooldescription?: string;
  }
  interface InputHTMLAttributes<T> extends HTMLAttributes<T> {
    toolparamdescription?: string;
  }
}

type AgentSubmitEvent = SubmitEvent & {
  agentInvoked?: boolean;
  respondWith?: (result: Promise<unknown>) => void;
};

function filterFaq(query: string) {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matches: { question: string; answer: string }[] = [];
  document.querySelectorAll<HTMLElement>("[data-faq-item]").forEach((item) => {
    const hit = words.every((w) => (item.textContent ?? "").toLowerCase().includes(w));
    item.hidden = !hit;
    // Items are <details>: open the matches while searching (an empty query leaves them as they are)
    if (words.length > 0 && item instanceof HTMLDetailsElement) item.open = hit;
    if (hit) {
      matches.push({
        question: item.querySelector("h3")?.textContent ?? "",
        answer: item.querySelector("p")?.textContent ?? "",
      });
    }
  });
  return matches;
}

export function FaqSearch() {
  const [status, setStatus] = useState("");

  const run = (query: string) => {
    const matches = filterFaq(query);
    setStatus(
      query.trim() === ""
        ? ""
        : matches.length === 0
          ? "No answers match. Try another word."
          : `${matches.length} ${matches.length === 1 ? "answer" : "answers"} match.`
    );
    return matches;
  };

  return (
    <form
      id="faq-search"
      role="search"
      action="#faq"
      toolname="searchFAQ"
      tooldescription="Search ScraperFlow's FAQ for an answer"
      onSubmit={(e) => {
        e.preventDefault();
        const query = String(new FormData(e.currentTarget).get("q") ?? "");
        const matches = run(query);
        const native = e.nativeEvent as AgentSubmitEvent;
        if (typeof native.respondWith === "function") native.respondWith(Promise.resolve(matches));
      }}
      className="max-w-md"
    >
      <label htmlFor="faq-search-input" className="text-sm font-medium">
        Search the FAQ
      </label>
      <div className="mt-2 flex gap-2">
        <div className="relative flex-1">
          <SearchIcon
            aria-hidden
            size={16}
            strokeWidth={1.5}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
          />
          <Input
            id="faq-search-input"
            name="q"
            type="search"
            autoComplete="off"
            placeholder="e.g. pricing"
            toolparamdescription="Words to look for in the questions and answers, e.g. 'schedule' or 'pricing'"
            onChange={(e) => run(e.target.value)}
            className="h-9 bg-background pl-9 [&::-webkit-search-cancel-button]:appearance-none"
          />
        </div>
        <Button type="submit" variant="outline" className="h-9">
          Search
        </Button>
      </div>
      <div role="status" aria-live="polite" className="mt-2 min-h-5 text-sm text-muted-foreground">
        {status}
      </div>
    </form>
  );
}
