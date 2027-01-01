---
# gstack: design-md-format=spec
name: ScraperFlow
description: Graphite studio. Calm, precise control for people who build and schedule scraping workflows. Quiet graphite surfaces, exact type, one emerald accent.
colors:
  background: "#fafafa"
  surface: "#ffffff"
  surface-raised: "#f4f4f5"
  sidebar: "#ffffff"
  canvas: "#f6f6f7"
  border: "#e4e4e7"
  input-border: "#dfdfe2"
  text: "#171717"
  text-muted: "#616161"
  primary: "#047857"
  on-primary: "#ffffff"
  success: "#16a34a"
  error: "#dc2626"
  dark-background: "#141415"
  dark-surface: "#19191b"
  dark-surface-raised: "#232325"
  dark-sidebar: "#0f0f10"
  dark-canvas: "#111112"
  dark-border: "#27272a"
  dark-input-border: "#2c2c2f"
  dark-text: "#ededed"
  dark-text-muted: "#a1a1a6"
  dark-primary: "#3ecf8e"
  dark-on-primary: "#0c0c0e"
  dark-success: "#4cc38a"
  dark-error: "#e5484d"
  task-browser: "#f472b6"
  task-interaction: "#fb923c"
  task-extraction: "#fb7185"
  task-table: "#4ade80"
  task-files: "#818cf8"
  task-wait: "#fbbf24"
  task-delay: "#c084fc"
  task-logic: "#60a5fa"
  task-transform: "#22d3ee"
  task-email: "#f87171"
typography:
  page-title:
    fontFamily: Geist
    fontWeight: 600
    fontSize: 1.5rem
    letterSpacing: -0.01em
  section-title:
    fontFamily: Geist
    fontWeight: 600
    fontSize: 1.25rem
    letterSpacing: -0.01em
  card-title:
    fontFamily: Geist
    fontWeight: 600
    fontSize: 1rem
  body:
    fontFamily: Geist
    fontWeight: 400
    fontSize: 0.875rem
    lineHeight: 1.5
  label:
    fontFamily: Geist
    fontWeight: 500
    fontSize: 0.8125rem
  caption:
    fontFamily: Geist
    fontWeight: 400
    fontSize: 0.75rem
  mono:
    fontFamily: Geist Mono
    fontSize: 0.8125rem
    fontFeature: tnum
rounded:
  sm: 6px
  md: 8px
  lg: 10px
  xl: 12px
  full: 9999px
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.on-primary}"
    rounded: "{rounded.md}"
    height: 36px
  button-secondary:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.text}"
    borderColor: "{colors.border}"
    rounded: "{rounded.md}"
  button-destructive:
    backgroundColor: "{colors.error}"
    textColor: "#ffffff"
    rounded: "{rounded.md}"
  input:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.input-border}"
    rounded: "{rounded.md}"
    height: 36px
  card:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
  dialog:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.xl}"
  workflow-node:
    backgroundColor: "{colors.surface}"
    borderColor: "{colors.border}"
    rounded: "{rounded.lg}"
  nav-link-active:
    backgroundColor: "{colors.surface-raised}"
    textColor: "{colors.text}"
---

# ScraperFlow

## Overview

**Creative North Star:** Graphite studio: a quiet, exact instrument for building and running scraping workflows, because the people using it trust it with scheduled jobs, credentials and credits, and want to feel in control rather than entertained.
**Product context:** Web app where developers and ops people wire scraping tasks on a canvas, run them on demand or on a schedule, and read per-step logs. Peers: workflow and automation builders. Project type: app UI (dashboard, node editor, run history, billing).
**Mode per surface:**
- Home, Workflows, Credentials, Billing, Run details: Operate.
- Workflow editor: Operate (the canvas is the workspace).
- Sign-in / sign-up: the Clerk card on the editor canvas (dot grid, theme toggle in the header). From 1280px wide, a real five-step workflow sits around the card with its edges, its schedule (`0 9 * * 1-5`), a Mon-Fri strip and a run log; below 1280px the schedule and the Mon-Fri strip sit above the card instead (left out when the window is under 700px tall). Backdrop chosen in design-shotgun round auth-page-5k7c (2026-12-14); the "On schedule" sequence added 2027-01-01 (see Motion).
- README screenshots: the product itself, framed, no marketing layer.
**Reference sites:** none (no research; built from the shipped UI).
**Memorable thing:** "Calm, precise control." Every decision below serves it.
**Key characteristics:**
- Graphite neutrals with exactly one accent colour (emerald).
- Numbers, IDs, cron expressions, timestamps and logs in Geist Mono with tabular figures.
- Flat surfaces: borders and surface steps, never decorative shadows.
- Colour carries information only: emerald = act or succeeded, task hue = what kind of step.
- The live run on the canvas is the one moving thing.

## Colors

**Strategy:** Restrained. Neutrals plus one accent, so colour stays rare and meaningful.
**Light or dark:** Both, following the operating system, with a toggle kept in the header. The use scene is a developer at a desk across a workday and into the evening, so neither theme is the "real" one; both get equal care.

- `primary` (emerald) marks the one main action per view (Create workflow, Execute, Save schedule, Continue to checkout), focus rings, the selected pack and success states that need emphasis. It never fills large areas or decorates.
- `success` and `error` are status colours only: run status dots, phase badges, log levels, destructive buttons. Errors also always carry a text label or icon, never colour alone.
- Task hues come from `lib/workflow/task/colors.ts` and appear only on task icons, node header tints and titles, and handles and edges (coloured by data type). They never appear on page chrome, stat cards, charts or backgrounds.
- Neutrals are a cool graphite ramp. Hierarchy comes from surface steps: background, then surface, then surface-raised for hover and active states.
- Dark mode is not inverted light mode. Surfaces get lighter as they rise (sidebar darkest, then background, then surface, then raised), and the accent shifts to the brighter #3ecf8e so it keeps contrast without glowing. Text is off-white #ededed, not pure white.
- Implementation: CSS variables in `app/globals.css` (HSL triplets for shadcn/ui) are the source of truth. This file mirrors them.

## Typography

Geist and Geist Mono, loaded from the `geist` npm package (v1.10.0, SIL Open Font License) through `next/font` in `app/layout.tsx`. The world is developer tools and terminals, read at working distance, so the type is a neutral grotesk for reading plus a monospace for anything compared, copied or scanned in columns.

- **Geist Sans** for everything people read: page titles (24/600), section titles (20/600), card and dialog titles (16/600), body (14/400, line height 1.5), labels (13/500), captions and helper text (12/400). Stylistic sets `ss01` and `cv11` are on globally.
- **Geist Mono** with `tabular-nums` for data: credit balances and costs, run and execution IDs, cron and interval expressions, timestamps, durations, log lines, URLs inside node fields. Prose is never set in mono.
- **Overused-face exception:** Geist is a common default for this kind of app. It stays because it was an explicit product decision and it suits an Operate surface. The tradeoff, accepted: type alone does not set ScraperFlow apart; restraint in colour and the live canvas do.
- No display sizes: the largest text is the 24px page title. Headings differ from body by size and weight, never by colour or gradient.

## Layout

- App shell: fixed left sidebar (brand tile, credit balance, Workspace navigation) plus a workspace with a breadcrumb header. The editor replaces the shell with a top bar, a collapsible task panel and a full-bleed canvas.
- Workspace content has page padding of 32px on desktop and a page header row (title + one-line description on the left, the primary action on the right).
- Lists are tables or rows, not card grids. Workflows are rows with task-icon chips, schedule, run count and last run; credentials and invoices follow the same pattern.
- Density: comfortable-dense on a 4px base. Rows run about 72-80px; controls are 36px high (32px compact in the editor).
- Spacing rhythm: 8-12px inside a component, 16-24px between related groups, 32-48px between page sections. More space above a heading than below it.
- Breakpoints follow Tailwind defaults; under 768px the sidebar collapses and table columns that are not essential hide.

## Elevation & Depth

- In-page surfaces are flat: a 1px `border` plus a surface step. No shadows on cards, tables, nodes or the sidebar.
- Only floating layers get a shadow: dialogs, popovers, dropdown menus, toasts. That shadow is an offset with a soft blur (for example `0 8px 24px` at low opacity plus a tight `0 2px 6px`), never a zero-offset coloured glow.
- The canvas uses a faint dot grid as the one background texture, because it orients position when panning. The only other place it appears is the sign-in / sign-up backdrop, which is styled as that canvas.

## Shapes

- Radius hierarchy from the `--radius` token (10px): `sm` 6px for chips, small badges and node fields; `md` 8px for buttons and inputs; `lg` 10px for cards, tables, nodes and the canvas frame; `xl` 12px for dialogs.
- Nested elements follow inner radius = outer radius − gap. A node (10px) holding a field with 8px padding uses a 6px field radius.
- Never one bubbly radius on everything, and no pill buttons. Pills are only for counts and status chips.

## Components

- **Buttons:** primary (emerald fill), secondary (surface + border), ghost (no border), destructive (error fill). Hover changes background over 150ms ease-out. Focus-visible shows a 2px ring in `primary` with a 2px offset. Disabled is 50% opacity with `not-allowed`. Loading labels end in an ellipsis character ("Saving…").
- **Inputs:** 36px, `input-border`, label always visible above (never placeholder-as-label), helper text below in 12px muted. Errors show inline at the field with a specific fix.
- **Dialogs:** title + one-line description, body, footer with Cancel (ghost) then the action. Destructive confirmations ask for the typed name. Dialogs reset when closed.
- **Workflow nodes:** surface card with a header tinted 8% toward the task hue and the title in that hue; credit cost in mono on the right; fields below; outputs listed at the bottom with handles coloured by data type. Live status shows as a badge on the top edge (Queued, Running, Done, Failed) plus a border in the status colour. Published workflows render read-only: no drag, no delete, disabled fields.
- **Status:** a 6px dot plus a word (Completed, Failed, Running, Skipped), with time in mono.
- **Empty states:** one muted icon, one sentence on what goes here, one primary action. No illustrations.
- **Loading:** skeletons shaped like the real content (rows, stat tiles, nodes), no spinners for whole pages.
- **Toasts:** sonner, bottom right; on small screens (up to 600px wide or 480px tall) at the top under the header, clear of dialog and zoom buttons; success and error use status colours on the icon only.

## Do's and Don'ts

- Do keep one primary (emerald) action per view.
- Do put every number, ID, cron, timestamp and log line in Geist Mono with tabular figures.
- Do signal state with a tint, an icon or a label, plus text, never colour alone.
- Do design empty, loading, error and long-content states for every list and dialog.
- Do check both themes for every change.
- Don't put task hues on stat cards, charts, page backgrounds or navigation.
- Don't add shadows to in-page surfaces, glows on dark mode, or gradients anywhere.
- Don't nest cards, or build pages from stacks of cards when a table or rows will do.
- Don't add a second accent colour, purple/indigo gradients, or coloured left borders on cards.
- Don't animate anything that does not report a change of state (one exception: the sign-in / sign-up backdrop, see Motion).

## Motion

- **Approach:** minimal-functional.
- **Easing:** ease-out `cubic-bezier(0.16, 1, 0.3, 1)` to enter and exit, ease-in-out `cubic-bezier(0.65, 0, 0.35, 1)` to move, `linear` if constant; never ease-in on UI.
- **Duration:** 100-150ms for press and hover, 150-250ms for controls and popovers, 250-300ms for dialogs, sheets and toasts. Nothing longer.
- **Reduced motion:** respect `prefers-reduced-motion` by dropping transitions; state changes still show instantly.
- **The one authored moment:** during a live run, each node on the canvas changes border and badge (Queued → Running → Done or Failed) as the run reaches it, and the top bar shows "Running N of M". Nothing else on the canvas animates.
- **Exception, sign-in and sign-up only ("On schedule"):** on page load the backdrop plays the schedule once: five weekday runs, 800ms apart, each lighting the five nodes in turn with the editor's running ring (340ms per node, 90ms apart), outlining its day in emerald, then landing that day's dot (250ms) and its run-log line (300ms). About 4.5 seconds in total, never looped, `transform` and `opacity` only. The Clerk card is not animated and is usable from the first frame. The resting styles are the finished week, so reduced motion (and no CSS animation support) shows the end state. Keyframes live in `app/(auth)/auth-motion.css`. The duration limits and the "state changes only" rule still apply everywhere else.

## Decisions Log

| Date | Decision | Rationale |
|------|----------|-----------|
| 2026-12-13 | Graphite studio direction; keep the SquareDashedMousePointer logo on a flat emerald tile; Geist + Geist Mono; light and dark with toggle | User's choice from the redesign design board |
| 2026-12-13 | Task colours: "Original colours" option, mapped in `lib/workflow/task/colors.ts` | User preferred the pre-redesign task hues over tinted categories |
| 2026-12-14 | Initial DESIGN.md created; memorable thing "calm, precise control"; three rules adopted: mono for all data, colour means only act/succeeded or step type, no shadows on in-page surfaces | Created by /design-consultation from the shipped UI and design knowledge (no research, outside voices skipped) |
| 2026-12-14 | Landing page: V1 "live run hero" from design-shotgun round landing-b014; motion rule amended for the landing hero loop, scroll reveals and bar growth (off under reduced motion) | User's choice from the landing design board |
| 2026-12-28 | Landing page and its public subpages removed; `/` redirects to `/home`; the landing motion exception no longer applies | User's request: keep only the app |
| 2026-12-28 | Page titles back to 600; navigation, stat cards, credit packs, credential types and dialog tiles use neutral icons; toasts at the top on small screens | User's choice: the app follows this document, and toasts no longer cover buttons on phones |
| 2027-01-01 | Sign-in and sign-up backdrop plays the "On schedule" sequence (option 4a): node sweep, Mon-Fri strip, run log, compact strip above the card below 1280px. Motion rules get an exception for these two pages only; no landing page and no new in-app motion | User's choice from the five motion options |
