import { GetCredentialsForUser } from "@/actions/credentials/getCredentialsForUser";
import {
  KeyIcon,
  KeyRoundIcon,
  LockIcon,
  MailIcon,
  SettingsIcon,
} from "lucide-react";
import React, { Suspense } from "react";
import CreateCredentialDialog from "./_components/CreateCredentialDialog";
import { format } from "date-fns";
import DeleteCredentialDialog from "./_components/DeleteCredentialDialog";
import { CredentialType } from "@/schema/credential";
import { CredentialListSkeleton } from "./_components/CredentialsSkeleton";

function CredentialsPage() {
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
        <Suspense fallback={<CredentialListSkeleton />}>
          <UserCredentials />
        </Suspense>
      </div>
    </div>
  );
}

export default CredentialsPage;

function getCredentialTypeLabel(type: string) {
  switch (type) {
    case CredentialType.SMTP_EMAIL:
      return "Gmail account";
    case CredentialType.API_KEY:
      return "API key";
    case CredentialType.CUSTOM:
      return "Custom";
    default:
      return "Unknown";
  }
}

function getCredentialTypeIcon(type: string) {
  switch (type) {
    case CredentialType.SMTP_EMAIL:
      return MailIcon;
    case CredentialType.API_KEY:
      return KeyIcon;
    default:
      return SettingsIcon;
  }
}

async function UserCredentials() {
  const credentials = await GetCredentialsForUser();
  if (!credentials) {
    return (
      <p className="rounded-xl border px-5 py-4 text-sm text-destructive">
        Something went wrong
      </p>
    );
  }
  if (credentials.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-4 rounded-xl border border-dashed px-6 py-16 text-center">
        <div className="flex size-10 items-center justify-center rounded-lg bg-secondary">
          <KeyRoundIcon size={16} strokeWidth={1.5} className="text-muted-foreground" />
        </div>
        <div className="flex flex-col gap-1">
          <p className="font-medium">No credentials yet</p>
          <p className="text-sm text-muted-foreground">
            Add an email account or API key for workflows that need one
          </p>
        </div>
        <CreateCredentialDialog triggerText="Add credential" />
      </div>
    );
  }
  return (
    <div className="overflow-hidden rounded-xl border bg-card">
      {/* 48rem, not md: with large browser text the columns would squeeze out
          the names, and rem follows that setting */}
      <div className="hidden h-10 grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_36px] items-center gap-6 border-b px-5 text-xs text-muted-foreground [@media(min-width:48rem)]:grid">
        <span>Name</span>
        <span>Type</span>
        <span>Created</span>
        <span aria-hidden />
      </div>
      <div className="divide-y">
        {credentials.map((credential) => {
          const type = credential.type || CredentialType.CUSTOM;
          const TypeIcon = getCredentialTypeIcon(type);
          return (
            <div
              key={credential.id}
              className="flex min-h-14 items-center gap-6 px-5 py-3 [@media(min-width:48rem)]:grid [@media(min-width:48rem)]:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_36px]"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <TypeIcon
                  aria-hidden
                  size={16}
                  strokeWidth={1.5}
                  className="shrink-0 text-muted-foreground"
                />
                <div className="flex min-w-0 flex-col">
                  <p className="truncate text-sm font-medium">{credential.name}</p>
                  {credential.description && (
                    <p className="truncate text-xs text-muted-foreground">
                      {credential.description}
                    </p>
                  )}
                </div>
              </div>
              <span className="hidden text-sm text-muted-foreground [@media(min-width:48rem)]:block">
                {getCredentialTypeLabel(type)}
              </span>
              <span className="hidden font-mono text-xs tabular-nums text-muted-foreground [@media(min-width:48rem)]:block">
                {format(credential.createdAt, "yyyy-MM-dd")}
              </span>
              <DeleteCredentialDialog name={credential.name} />
            </div>
          );
        })}
      </div>
    </div>
  );
}
