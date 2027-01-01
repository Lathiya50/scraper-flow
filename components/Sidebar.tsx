"use client";
import {
  CoinsIcon,
  HomeIcon,
  Layers2Icon,
  MenuIcon,
  ShieldCheckIcon,
} from "lucide-react";
import React from "react";
import Logo from "./Logo";
import Link from "next/link";
import { Button, buttonVariants } from "./ui/button";
import { usePathname } from "next/navigation";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import UserAvailableCreditsBadge from "./UserAvailableCreditsBadge";

const routes = [
  {
    href: "home",
    label: "Home",
    icon: HomeIcon,
  },
  {
    href: "workflows",
    label: "Workflows",
    icon: Layers2Icon,
  },
  {
    href: "credentials",
    label: "Credentials",
    icon: ShieldCheckIcon,
  },
  {
    href: "billing",
    label: "Billing",
    icon: CoinsIcon,
  },
];

function DesktopSidebar() {
  const pathname = usePathname();
  const activeRoute =
    routes.find(
      (route) =>
        pathname === `/${route.href}` ||
        pathname.startsWith(`/${route.href}/`)
    ) || routes[0];
  return (
    <aside className="hidden relative md:flex md:flex-col w-60 min-w-[240px] max-w-[40vw] shrink-0 h-full overflow-y-auto bg-sidebar border-r">
      <div className="flex h-14 items-center px-4">
        <Logo />
      </div>
      <div className="px-3 pt-2">
        <UserAvailableCreditsBadge />
      </div>
      <p className="px-6 pb-2 pt-6 text-xs text-muted-foreground">Workspace</p>
      <nav aria-label="Workspace" className="flex flex-col gap-0.5 px-3">
        {routes.map((route) => (
          <Link
            key={route.href}
            href={`/${route.href}`}
            aria-current={activeRoute.href === route.href ? "page" : undefined}
            className={buttonVariants({
              variant:
                activeRoute.href === route.href
                  ? "sidebarActiveItem"
                  : "sidebarIcon",
            })}
          >
            <route.icon size={16} strokeWidth={1.5} />
            <span>{route.label}</span>
          </Link>
        ))}
      </nav>
    </aside>
  );
}

export default DesktopSidebar;

export function MobileSidebar() {
  const [open, setOpen] = React.useState(false);
  const pathname = usePathname();
  // Close the sheet whenever the route changes (link click, back/forward)
  const [lastPathname, setLastPathname] = React.useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }
  const activeRoute =
    routes.find(
      (route) =>
        pathname === `/${route.href}` ||
        pathname.startsWith(`/${route.href}/`)
    ) || routes[0];
  return (
    <div className="block md:hidden">
      <nav className="flex items-center pr-2">
        <Sheet open={open} onOpenChange={setOpen}>
          <SheetTrigger asChild>
            <Button
              variant={"ghost"}
              size={"icon"}
              className="coarse:size-10"
              aria-label="Open menu"
            >
              <MenuIcon />
            </Button>
          </SheetTrigger>
          <SheetContent
            className="w-[280px] space-y-4 overflow-y-auto bg-sidebar"
            side={"left"}
            aria-describedby={undefined}
          >
            <SheetTitle className="sr-only">Menu</SheetTitle>
            <Logo />
            <UserAvailableCreditsBadge />
            <div className="flex flex-col gap-1">
              {routes.map((route) => (
                <Link
                  key={route.href}
                  href={`/${route.href}`}
                  aria-current={
                    activeRoute.href === route.href ? "page" : undefined
                  }
                  className={buttonVariants({
                    variant:
                      activeRoute.href === route.href
                        ? "sidebarActiveItem"
                        : "sidebarIcon",
                  })}
                  onClick={() => setOpen(false)}
                >
                  <route.icon size={16} strokeWidth={1.5} />
                  <span>{route.label}</span>
                </Link>
              ))}
            </div>
          </SheetContent>
        </Sheet>
      </nav>
    </div>
  );
}
