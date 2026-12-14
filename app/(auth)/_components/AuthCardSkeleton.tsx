import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/**
 * Placeholder with the footprint of Clerk's default card (25rem wide, capped
 * to the viewport like Clerk's own max-width) shown until Clerk has loaded.
 */
export default function AuthCardSkeleton({ className }: { className?: string }) {
  return (
    <div aria-busy="true" className="w-[400px] max-w-[calc(100vw-2.5rem)]">
      <span className="sr-only" role="status">
        Loading
      </span>
      <Skeleton className={cn("h-[480px] w-full rounded-xl", className)} />
    </div>
  );
}
