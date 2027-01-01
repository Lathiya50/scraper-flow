"use client";
import { Period } from "@/types/analytics";
import React from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useRouter, useSearchParams } from "next/navigation";

const MONTH_NAMES = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
] as const;
function PeriodSelector({
  periods,
  selectedPeriod,
}: {
  selectedPeriod: Period;
  periods: Period[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  // A month from the URL can lie outside the listed years; without its own
  // item the trigger would be blank
  const options = periods.some(
    (p) => p.month === selectedPeriod.month && p.year === selectedPeriod.year
  )
    ? periods
    : [selectedPeriod, ...periods];
  return (
    <Select
      value={`${selectedPeriod.month}-${selectedPeriod.year}`}
      onValueChange={(value) => {
        const [month, year] = value.split("-");
        const params = new URLSearchParams(searchParams);
        params.set("month", month);
        params.set("year", year);
        router.push(`?${params.toString()}`);
      }}
    >
      <SelectTrigger aria-label="Month" className="w-[11.25rem] bg-card">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        {options.map((period) => (
          <SelectItem
            key={`${period.month}-${period.year}`}
            value={`${period.month}-${period.year}`}
          >
            {`${MONTH_NAMES[period.month]} ${period.year}`}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}

export default PeriodSelector;
