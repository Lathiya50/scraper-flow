// The landing hero: the example workflow as canvas nodes, with one calm CSS
// loop: Queued -> each node runs in turn (edges draw, credits tick up) -> Done.
// Keyframes are generated from the real step credits. It is a server component
// and pure CSS: the server HTML shows the Done state, which is also what
// prefers-reduced-motion (and any browser without the animation) keeps.
import { CheckCircle2Icon, CircleDashedIcon } from "lucide-react";
import { exampleWorkflow } from "@/lib/marketing/content";
import { TaskIcon, typeForLabel } from "./landing-kit";

const CYCLE_S = 11;
const Q = 6; // % of the cycle spent queued
const SLOT = 13; // % per step
const HOLD_END = 93; // done state held until here
const FADE = 1.6; // % ≈ 175ms

type Stop = [number, string];
const r = (n: number) => Math.round(n * 100) / 100;
const kf = (name: string, stops: Stop[]) =>
  `@keyframes ${name}{${stops.map(([p, v]) => `${r(p)}%{${v}}`).join("")}}`;

/** Visible (opacity 1) between a and b, faded in/out over FADE. */
const win = (name: string, a: number, b: number): string => {
  const stops: Stop[] = [];
  if (a <= 0) stops.push([0, "opacity:1"]);
  else stops.push([0, "opacity:0"], [a, "opacity:0"], [a + FADE, "opacity:1"]);
  if (b >= 100) stops.push([100, "opacity:1"]);
  else stops.push([b, "opacity:1"], [b + FADE, "opacity:0"], [100, "opacity:0"]);
  return kf(name, stops);
};

function buildCss(credits: number[]) {
  const total = credits.reduce((a, b) => a + b, 0);
  const start = (i: number) => Q + SLOT * i;
  const end = (i: number) => Q + SLOT * (i + 1);
  const doneAt = end(credits.length - 1);
  const parts: string[] = [];
  const rules: string[] = [];
  const anim = (name: string) => `animation:${name} ${CYCLE_S}s linear infinite`;

  credits.forEach((_, i) => {
    parts.push(win(`lr-wait${i}`, 0, start(i)).replace("100%{opacity:0}", `${HOLD_END + FADE}%{opacity:0}100%{opacity:1}`));
    parts.push(win(`lr-run${i}`, start(i), end(i) - FADE));
    parts.push(win(`lr-done${i}`, end(i) - FADE, HOLD_END));
    rules.push(
      `.live-run [data-n="${i}"] .lr-wait{${anim(`lr-wait${i}`)}}`,
      `.live-run [data-n="${i}"] .lr-run,.live-run [data-n="${i}"] .lr-ring{${anim(`lr-run${i}`)}}`,
      `.live-run [data-n="${i}"] .lr-done{${anim(`lr-done${i}`)}}`
    );
    if (i < credits.length - 1) {
      const e = end(i);
      parts.push(
        kf(`lr-edge${i}`, [
          [0, "clip-path:inset(0 100% 100% 0)"],
          [e - 3, "clip-path:inset(0 100% 100% 0)"],
          [e, "clip-path:inset(0 0 0 0)"],
          [HOLD_END, "clip-path:inset(0 0 0 0)"],
          [HOLD_END + FADE, "clip-path:inset(0 100% 100% 0)"],
          [100, "clip-path:inset(0 100% 100% 0)"],
        ])
      );
      rules.push(`.live-run [data-e="${i}"] .lr-edge{${anim(`lr-edge${i}`)}}`);
    }
  });

  // Credits tick up while each step runs; the progress bar follows the same curve
  const cr: Stop[] = [[0, "--lr-cr:0"], [start(0), "--lr-cr:0"]];
  const pb: Stop[] = [[0, "transform:scaleX(0)"], [start(0), "transform:scaleX(0)"]];
  let sum = 0;
  credits.forEach((c, i) => {
    sum += c;
    cr.push([end(i), `--lr-cr:${sum}`]);
    pb.push([end(i), `transform:scaleX(${r(sum / total)})`]);
  });
  cr.push([HOLD_END, `--lr-cr:${total}`], [HOLD_END + 0.1, "--lr-cr:0"], [100, "--lr-cr:0"]);
  pb.push([HOLD_END, "transform:scaleX(1)"], [HOLD_END + FADE, "transform:scaleX(0)"], [100, "transform:scaleX(0)"]);
  parts.push(kf("lr-cr", cr), kf("lr-pb", pb));
  parts.push(win("lr-ph-q", 0, Q).replace("100%{opacity:0}", `${HOLD_END + FADE}%{opacity:0}100%{opacity:1}`));
  parts.push(win("lr-ph-r", Q, doneAt - FADE));
  parts.push(win("lr-ph-d", doneAt - FADE, HOLD_END));
  rules.push(
    `.lr-counter{${anim("lr-cr")}}`,
    `.lr-progress{${anim("lr-pb")}}`,
    `.lr-ph-q{${anim("lr-ph-q")}}`,
    `.lr-ph-r{${anim("lr-ph-r")}}`,
    `.lr-ph-d{${anim("lr-ph-d")}}`
  );

  return `
@property --lr-cr{syntax:"<integer>";inherits:false;initial-value:${total}}
.lr-counter{--lr-cr:${total};counter-reset:lrc var(--lr-cr)}
.lr-counter::after{content:counter(lrc)}
.lr-wait,.lr-run,.lr-ring,.lr-ph-q,.lr-ph-r{opacity:0}
.lr-done,.lr-ph-d{opacity:1}
@keyframes lr-dot{0%,100%{opacity:1}50%{opacity:.35}}
@media (prefers-reduced-motion: no-preference){
${parts.join("\n")}
${rules.join("\n")}
.lr-run .lr-dot{animation:lr-dot 900ms ease-in-out infinite}
}`;
}

export function LiveRunCanvas() {
  const steps = exampleWorkflow.steps;
  const credits = steps.map((s) => s.credits);
  return (
    <figure
      className="live-run relative overflow-hidden rounded-xl border bg-canvas"
      aria-label={`Example workflow run: ${steps.map((s) => s.label).join(", then ")}. ${exampleWorkflow.credits} credits per run.`}
    >
      <style dangerouslySetInnerHTML={{ __html: buildCss(credits) }} />
      {/* Toolbar, like the editor's top bar */}
      <div className="relative flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b bg-card px-4 py-3">
        <div className="min-w-0">
          <div className="truncate text-sm font-medium">Headline to webhook</div>
          <div className="font-mono text-xs text-muted-foreground">{steps.length} steps</div>
        </div>
        <div className="flex items-center gap-3">
          <span className="relative inline-grid h-7 min-w-[5.5rem] items-center rounded-full border px-3 font-mono text-xs [&>*]:[grid-area:1/1]">
            <span className="lr-ph-q inline-flex items-center gap-1.5 text-muted-foreground">
              <span className="size-1.5 rounded-full bg-muted-foreground" />
              Queued
            </span>
            <span className="lr-ph-r inline-flex items-center gap-1.5 text-foreground">
              <span className="size-1.5 rounded-full bg-primary" />
              Running
            </span>
            <span className="lr-ph-d inline-flex items-center gap-1.5 text-foreground">
              <CheckCircle2Icon aria-hidden size={12} className="text-success" />
              Done
            </span>
          </span>
          <span className="inline-flex h-7 items-baseline gap-1 rounded-md border bg-background px-2.5 pt-1 font-mono text-xs tabular-nums">
            <span aria-hidden className="lr-counter inline-block min-w-[2ch] text-right text-sm font-semibold text-foreground" />
            <span className="sr-only">{exampleWorkflow.credits}</span>
            <span className="text-muted-foreground">credits</span>
          </span>
        </div>
        <span aria-hidden className="lr-progress absolute inset-x-0 bottom-0 h-0.5 origin-left bg-primary" />
      </div>

      {/* Canvas */}
      <div className="bg-[radial-gradient(hsl(var(--muted-foreground)/0.22)_1px,transparent_1.2px)] bg-[length:18px_18px] px-4 py-8 sm:px-8 lg:py-14">
        <ol className="mx-auto flex max-w-sm flex-col items-stretch lg:max-w-none lg:flex-row lg:items-center">
          {steps.map((step, i) => {
            const type = typeForLabel(step.label);
            return (
              <li key={step.label} className="contents">
                {i > 0 && (
                  <span aria-hidden data-e={i - 1} className="relative mx-auto block h-6 w-px shrink-0 bg-border lg:mx-0 lg:h-px lg:w-auto lg:flex-[0.35]">
                    <span className="lr-edge absolute inset-0 bg-primary" />
                  </span>
                )}
                <div data-n={i} className="relative rounded-lg border bg-card lg:flex-1">
                  <span aria-hidden className="lr-ring pointer-events-none absolute -inset-px rounded-lg border-2 border-primary" />
                  <div className="flex items-center gap-2 border-b px-3 py-2">
                    <TaskIcon type={type} size={14} />
                    <span className="min-w-0 flex-1 text-[13px] font-medium leading-tight">{step.label}</span>
                    <span className="font-mono text-[11px] tabular-nums text-muted-foreground">{step.credits} cr</span>
                  </div>
                  <div className="grid h-8 items-center px-3 font-mono text-[11px] [&>*]:[grid-area:1/1]">
                    <span className="lr-wait inline-flex items-center gap-1.5 text-muted-foreground">
                      <CircleDashedIcon aria-hidden size={12} />
                      Waiting
                    </span>
                    <span className="lr-run inline-flex items-center gap-1.5 text-foreground">
                      <span className="lr-dot size-1.5 rounded-full bg-primary" />
                      Running
                    </span>
                    <span className="lr-done inline-flex items-center gap-1.5 text-foreground">
                      <CheckCircle2Icon aria-hidden size={12} className="text-success" />
                      Done
                      <span className="text-muted-foreground">· {step.credits} cr</span>
                    </span>
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </div>
    </figure>
  );
}
