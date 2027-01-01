// Column template shared by the workflow list header (workflows/page.tsx),
// each WorkflowCard row and WorkflowListSkeleton, so they can never drift.
// From xl: beside the sidebar, narrower screens leave no room for the names.
// Keep the class string literal here: Tailwind scans app/**/*.ts.
export const workflowRowGrid =
  "xl:grid xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_64px_minmax(0,1.4fr)_204px] xl:items-center xl:gap-6";
