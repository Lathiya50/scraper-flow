import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { ImageResponse } from "next/og";
import { FREE_CREDITS, taskCount } from "@/lib/marketing/content";

export const alt = "ScraperFlow: build web scrapers on a visual canvas and run them on a schedule";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const GEIST = join(process.cwd(), "node_modules/geist/dist/fonts");

// DESIGN.md type: Geist for text, Geist Mono for numbers. If the font files
// can't be read the image still renders with the default font.
async function loadFonts() {
  try {
    const [regular, semibold, mono] = await Promise.all([
      readFile(join(GEIST, "geist-sans/Geist-Regular.ttf")),
      readFile(join(GEIST, "geist-sans/Geist-SemiBold.ttf")),
      readFile(join(GEIST, "geist-mono/GeistMono-Regular.ttf")),
    ]);
    return [
      { name: "Geist", data: regular, weight: 400 as const, style: "normal" as const },
      { name: "Geist", data: semibold, weight: 600 as const, style: "normal" as const },
      { name: "Geist Mono", data: mono, weight: 400 as const, style: "normal" as const },
    ];
  } catch {
    return undefined;
  }
}

// Social preview in the Graphite style: flat surface, one emerald accent.
export default async function OpengraphImage() {
  const fonts = await loadFonts();
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 72,
          background: "#141415",
          color: "#ededed",
          fontFamily: "Geist, sans-serif",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div
            style={{
              width: 56,
              height: 56,
              borderRadius: 12,
              background: "#047857",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12.034 12.681a.498.498 0 0 1 .647-.647l9 3.5a.5.5 0 0 1-.033.943l-3.444 1.068a1 1 0 0 0-.66.66l-1.067 3.443a.5.5 0 0 1-.943.033z" />
              <path d="M5 3a2 2 0 0 0-2 2M19 3a2 2 0 0 1 2 2M5 21a2 2 0 0 1-2-2M9 3h1M9 21h2M14 3h1M3 9v1M21 9v2M3 14v1" />
            </svg>
          </div>
          <div style={{ fontSize: 34, fontWeight: 600 }}>ScraperFlow</div>
        </div>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          <div style={{ fontSize: 64, fontWeight: 600, lineHeight: 1.1, letterSpacing: -1.5, maxWidth: 980 }}>
            Build web scrapers on a visual canvas and run them on a schedule
          </div>
          <div style={{ display: "flex", gap: 40, fontSize: 28, color: "#a1a1a6" }}>
            <span style={{ display: "flex", gap: 10, alignItems: "baseline" }}>
              <span style={{ fontFamily: "Geist Mono" }}>{taskCount}</span>
              <span>built-in tasks</span>
            </span>
            <span>Cron schedules</span>
            <span style={{ display: "flex", gap: 10, alignItems: "baseline", color: "#3ecf8e" }}>
              <span style={{ fontFamily: "Geist Mono" }}>{FREE_CREDITS}</span>
              <span>free credits</span>
            </span>
          </div>
        </div>
      </div>
    ),
    { ...size, fonts }
  );
}
