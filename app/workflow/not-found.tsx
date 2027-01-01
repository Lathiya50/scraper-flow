import Link from "next/link";
import { SearchXIcon } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";

// Shown inside the workflow layout when a workflow or run id does not exist
// or belongs to someone else.
export default function WorkflowNotFound() {
  return (
    <main className="flex min-h-0 flex-1 flex-col items-center justify-center gap-4 p-6 text-center">
      <SearchXIcon
        size={24}
        strokeWidth={1.5}
        className="text-muted-foreground"
        aria-hidden
      />
      <div className="flex flex-col gap-1">
        <h1 className="text-base font-semibold">Not found</h1>
        <p className="text-sm text-muted-foreground">
          This workflow or run was deleted, or you don&apos;t have access to it
        </p>
      </div>
      <Link href="/workflows" className={buttonVariants({ size: "sm" })}>
        Go to workflows
      </Link>
    </main>
  );
}
