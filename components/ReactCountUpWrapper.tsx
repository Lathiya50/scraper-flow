"use client";
import React, { useEffect } from "react";
import CountUp from "react-countup";

function ReactCountUpWrapper({
  value,
  animateOnMount = true,
}: {
  value: number;
  // false: show the first value as-is and only animate later changes,
  // so a value that is already known never counts up from 0
  animateOnMount?: boolean;
}) {
  const [mounted, setMounted] = React.useState(false);
  // Captured once: CountUp re-initialises whenever `start` changes
  const [initialValue] = React.useState(value);
  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    return animateOnMount ? "-" : value.toLocaleString("en-US");
  }
  return (
    <CountUp
      duration={0.5}
      preserveValue
      start={animateOnMount ? 0 : initialValue}
      end={value}
      decimals={0}
    />
  );
}

export default ReactCountUpWrapper;
