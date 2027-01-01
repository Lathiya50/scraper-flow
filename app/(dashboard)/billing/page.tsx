import React, { Suspense } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { GetAvailableCredits } from "@/actions/billing/getAvailableCredits";
import CreditsPurchase from "./_components/CreditsPurchase";
import { Period } from "@/types/analytics";
import { GetCreditUsageInPeriod } from "@/actions/analytics/getCreditUsageInPeriod";
import CreditUsageChat from "./_components/CreditUsageChat";
import { GetUserPurchaseHistory } from "@/actions/billing/getUserPurchaseHistory";
import InvoiceBtn from "./_components/InvoiceBtn";
import CheckoutReturn from "./_components/CheckoutReturn";
import { formatDate, formatAmount } from "@/lib/format";
import {
  BalanceCardSkeleton,
  CreditUsageCardSkeleton,
  TransactionHistorySkeleton,
} from "./_components/BillingSkeletons";

function BillingPage() {
  return (
    <div className="flex flex-col gap-8">
      <Suspense fallback={null}>
        <CheckoutReturn />
      </Suspense>
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">Billing</h1>
        <p className="text-sm text-muted-foreground">
          Credit balance, purchases and invoices
        </p>
      </div>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Suspense fallback={<BalanceCardSkeleton />}>
          <BalanceCard />
        </Suspense>
        <CreditsPurchase />
      </div>
      <Suspense fallback={<CreditUsageCardSkeleton />}>
        <CreditUsageCard />
      </Suspense>
      <Suspense fallback={<TransactionHistorySkeleton />}>
        <TransactionHistoryCard />
      </Suspense>
    </div>
  );
}

export default BillingPage;

async function BalanceCard() {
  const userBalance = await GetAvailableCredits();
  return (
    <Card>
      <CardContent className="flex flex-col gap-2 p-6">
        <p className="text-sm text-muted-foreground">Available credits</p>
        <p className="break-words text-4xl font-medium tracking-tight tabular-nums">
          {Math.max(userBalance, 0).toLocaleString("en-US")}
        </p>
        <p className="text-sm text-muted-foreground">
          Workflows stop running when your balance reaches zero
        </p>
      </CardContent>
    </Card>
  );
}

async function CreditUsageCard() {
  const period: Period = {
    month: new Date().getMonth(),
    year: new Date().getFullYear(),
  };
  const data = await GetCreditUsageInPeriod(period);
  return (
    <CreditUsageChat
      data={data}
      title="Credits consumed"
      description="Credits used per day this month"
    />
  );
}

async function TransactionHistoryCard() {
  const purchases = await GetUserPurchaseHistory();
  return (
    <Card>
      <CardHeader className="space-y-1 p-6 pb-4">
        <CardTitle>Transaction history</CardTitle>
        <CardDescription>Your credit purchases and invoices</CardDescription>
      </CardHeader>
      <CardContent className="px-0 pb-2">
        {purchases.length === 0 ? (
          <p className="border-t px-6 py-4 text-sm text-muted-foreground">
            No transactions yet
          </p>
        ) : (
          <div className="relative overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="h-10 border-t text-left text-xs text-muted-foreground">
                  <th className="hidden px-6 font-normal lg:table-cell">Date</th>
                  <th className="px-4 sm:px-6 font-normal">Description</th>
                  <th className="px-4 sm:px-6 text-right font-normal">Amount</th>
                  <th className="px-4 sm:px-6 text-right font-normal">
                    <span className="sr-only">Invoice</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {purchases.map((purchase) => (
                  <tr key={purchase.id} className="h-12 border-t">
                    <td className="hidden whitespace-nowrap px-6 font-mono text-xs lg:table-cell tabular-nums text-muted-foreground">
                      {formatDate(purchase.date)}
                    </td>
                    <td className="px-4 py-2 [overflow-wrap:anywhere] sm:px-6">
                      {purchase.description}
                      {/* Below lg the date has no column of its own */}
                      <span className="block font-mono text-xs tabular-nums text-muted-foreground lg:hidden">
                        {formatDate(purchase.date)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-4 sm:px-6 text-right font-mono tabular-nums">
                      {formatAmount(purchase.amount, purchase.currency)}
                    </td>
                    <td className="w-px whitespace-nowrap px-4 sm:px-6 text-right">
                      <InvoiceBtn id={purchase.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
