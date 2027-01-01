import React from "react";
import { LockIcon } from "lucide-react";
import CreateCredentialDialog from "./_components/CreateCredentialDialog";
import { CredentialListSkeleton } from "./_components/CredentialsSkeleton";

// Same layout as credentials/page.tsx. The add button needs no data, so the
// real dialog trigger renders here.
export default function CredentialsLoading() {
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-semibold tracking-tight">Credentials</h1>
          <p className="text-sm text-muted-foreground">
            Accounts and keys your workflows can use
          </p>
        </div>
        <CreateCredentialDialog triggerText="Add credential" />
      </div>
      <div className="flex flex-col gap-4">
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <LockIcon size={16} strokeWidth={1.5} className="shrink-0" />
          Credentials are encrypted before they are stored
        </p>
        <CredentialListSkeleton />
      </div>
    </div>
  );
}
