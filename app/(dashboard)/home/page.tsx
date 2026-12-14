import { GetPeriods } from "@/actions/analytics/getPeriods";
import React, { Suspense } from "react";
import { CirclePlayIcon, CoinsIcon, WaypointsIcon } from "lucide-react";
import PeriodSelector from "./_components/PeriodSelector";
import { Period } from "@/types/analytics";
import { GetStatsCardsValues } from "@/actions/analytics/getStatsCardsValues";
import StatsCard from "./_components/StatsCard";
import { GetWorkflowExecutionsStats } from "@/actions/analytics/getWorkflowExecutionsStats";
import ExecutionStatusChat from "./_components/ExecutionStatusChat";
import { GetCreditUsageInPeriod } from "@/actions/analytics/getCreditUsageInPeriod";
import CreditUsageChat from "../billing/_components/CreditUsageChat";
import {
  ExecutionStatusSkeleton,
  HomeCreditUsageSkeleton,
  PeriodSelectorSkeleton,
  StatsCardsSkeleton,
} from "./_components/HomeSkeletons";

const HomePage = ({
  searchParams,
}: {
  searchParams: { month?: string; year?: string };
}) => {
  const currentDate = new Date();
  const { month, year } = searchParams;
  const parsedMonth = parseInt(month ?? "");
  const parsedYear = parseInt(year ?? "");
  // Hand-edited URLs (?month=abc) would give an Invalid Date downstream
  const period: Period = {
    month:
      parsedMonth >= 0 && parsedMonth <= 11
        ? parsedMonth
        : currentDate.getMonth(),
    year:
      parsedYear >= 2000 && parsedYear <= currentDate.getFullYear() + 1
        ? parsedYear
        : currentDate.getFullYear(),
  };
  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <h1 className="text-2xl font-medium tracking-tight">Home</h1>
          <p className="text-sm text-muted-foreground">
            Workflow runs and credit usage for the selected month
          </p>
        </div>
        <Suspense fallback={<PeriodSelectorSkeleton />}>
          <PeriodSelectorWrapper selectedPeriod={period} />
        </Suspense>
      </div>
      <div className="flex flex-col gap-4">
        <Suspense fallback={<StatsCardsSkeleton />}>
          <StatsCards selectedPeriod={period} />
        </Suspense>
        <Suspense fallback={<ExecutionStatusSkeleton />}>
          <StatsExecutionStatus selectedPeriod={period} />
        </Suspense>
        <Suspense fallback={<HomeCreditUsageSkeleton />}>
          <CreditUsageInPeriod selectedPeriod={period} />
        </Suspense>
      </div>
    </div>
  );
};

export default HomePage;

async function PeriodSelectorWrapper({
  selectedPeriod,
}: {
  selectedPeriod: Period;
}) {
  const periods = await GetPeriods();
  return <PeriodSelector selectedPeriod={selectedPeriod} periods={periods} />;
}

const StatsCards = async ({ selectedPeriod }: { selectedPeriod: Period }) => {
  const data = await GetStatsCardsValues(selectedPeriod);
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <StatsCard
        title="Workflow executions"
        value={data.workflowExecutions}
        icon={CirclePlayIcon}
        iconClassName="text-blue-600 dark:text-blue-400"
      />
      <StatsCard
        title="Phase executions"
        value={data.phasesExecutions}
        icon={WaypointsIcon}
        iconClassName="text-purple-600 dark:text-purple-400"
      />
      <StatsCard
        title="Credits consumed"
        value={data.creditsConsumed}
        icon={CoinsIcon}
        iconClassName="text-amber-600 dark:text-amber-400"
      />
    </div>
  );
};

async function StatsExecutionStatus({
  selectedPeriod,
}: {
  selectedPeriod: Period;
}) {
  const data = await GetWorkflowExecutionsStats(selectedPeriod);
  return <ExecutionStatusChat data={data} />;
}

async function CreditUsageInPeriod({
  selectedPeriod,
}: {
  selectedPeriod: Period;
}) {
  const data = await GetCreditUsageInPeriod(selectedPeriod);
  return (
    <CreditUsageChat
      data={data}
      title="Daily credits spent"
      description="Credits used by successful and failed phases each day"
      compact
    />
  );
}
