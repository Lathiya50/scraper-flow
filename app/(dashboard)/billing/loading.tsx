import React from "react";
import CreditsPurchase from "./_components/CreditsPurchase";
import {
  BalanceCardSkeleton,
  CreditUsageCardSkeleton,
  TransactionHistorySkeleton,
} from "./_components/BillingSkeletons";

// Same layout as billing/page.tsx. The credit pack picker needs no data, so
// the real component renders here.
export default function BillingLoading() {
  return (
    <div className="flex flex-col gap-8" aria-busy="true">
      <span className="sr-only" role="status">
        Loading billing
      </span>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="text-sm text-muted-foreground">
          Credit balance, purchases and invoices
        </p>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <BalanceCardSkeleton />
        <CreditsPurchase />
      </div>
      <CreditUsageCardSkeleton />
      <TransactionHistorySkeleton />
    </div>
  );
}
