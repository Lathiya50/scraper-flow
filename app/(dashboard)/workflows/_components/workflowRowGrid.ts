// Column template shared by the workflow list header (workflows/page.tsx),
// each WorkflowCard row and WorkflowListSkeleton, so they can never drift.
// Keep the class string literal here: Tailwind scans app/**/*.ts.
export const workflowRowGrid =
  "lg:grid lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_64px_minmax(0,1.4fr)_200px] lg:items-center lg:gap-6";
