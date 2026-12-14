"use client";

import { useEffect } from "react";

// WebMCP (navigator.modelContext): lets an AI agent in the browser call
// read-only tools instead of scraping the page. Only browsers that ship the
// API get the tools; everywhere else this renders nothing and does nothing.
// The data comes from the server page as props (lib/marketing/content.ts), so
// no product code ends up in the client bundle.

type Faq = { q: string; a: string };
export type WebMcpPricing = {
  freeCredits: number;
  packs: { name: string; credits: number; priceUsd: number }[];
  tasks: { group: string; label: string; credits: number }[];
};

type ToolResult = { content: { type: "text"; text: string }[] };
type Tool = {
  name: string;
  description: string;
  inputSchema: Record<string, unknown>;
  annotations?: { readOnlyHint?: boolean };
  execute: (input: Record<string, unknown>) => Promise<ToolResult>;
};
type ModelContext = {
  registerTool?: (tool: Tool) => { unregister?: () => void } | void;
  unregisterTool?: (name: string) => void;
};

const text = (value: unknown): ToolResult => ({
  content: [{ type: "text", text: JSON.stringify(value) }],
});

export function WebMcpTools({ faqs, pricing }: { faqs: Faq[]; pricing: WebMcpPricing }) {
  useEffect(() => {
    const mc = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (typeof mc?.registerTool !== "function") return;

    const tools: Tool[] = [
      {
        name: "searchFAQ",
        description:
          "Search the ScraperFlow FAQ. Returns the question and answer pairs that contain every word of the query (all pairs for an empty query).",
        inputSchema: {
          type: "object",
          properties: { query: { type: "string", description: "Words to look for, e.g. 'schedule' or 'pricing'" } },
        },
        annotations: { readOnlyHint: true },
        execute: async ({ query }) => {
          const words = String(query ?? "").toLowerCase().split(/\s+/).filter(Boolean);
          const matches = faqs.filter((f) => {
            const haystack = `${f.q} ${f.a}`.toLowerCase();
            return words.every((w) => haystack.includes(w));
          });
          return text(matches.map((f) => ({ question: f.q, answer: f.a })));
        },
      },
      {
        name: "getPricing",
        description:
          "Get ScraperFlow pricing: the free credits for new accounts, the credit packs (USD) and the credits each task costs per run.",
        inputSchema: { type: "object", properties: {} },
        annotations: { readOnlyHint: true },
        execute: async () => text(pricing),
      },
    ];

    const cleanups = tools.map((tool) => {
      try {
        const registration = mc.registerTool!(tool);
        return () => {
          if (registration && typeof registration.unregister === "function") registration.unregister();
          else mc.unregisterTool?.(tool.name);
        };
      } catch {
        return () => {};
      }
    });
    return () => cleanups.forEach((cleanup) => cleanup());
  }, [faqs, pricing]);

  return null;
}
