import { cn } from "@/lib/utils";
import { SquareDashedMousePointer } from "lucide-react";
import Link from "next/link";
import React from "react";

interface LogoProps {
  fontSize?: string;
  iconSize?: number;
  // Inside the app the logo goes to the dashboard home; the auth pages pass "/sign-in"
  href?: string;
}
const Logo = ({
  fontSize = "text-base",
  iconSize = 16,
  href = "/home",
}: LogoProps) => {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-center gap-2.5 font-semibold tracking-tight text-foreground coarse:py-1.5",
        fontSize
      )}
    >
      <span className="flex items-center justify-center rounded-lg bg-primary p-1.5 text-primary-foreground shadow-[inset_0_1px_0_rgba(255,255,255,0.18)]">
        <SquareDashedMousePointer size={iconSize} strokeWidth={1.75} />
      </span>
      <span>ScraperFlow</span>
    </Link>
  );
};

export default Logo;
