"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import React from "react";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbSeparator,
} from "./ui/breadcrumb";
import { MobileSidebar } from "./Sidebar";

function BreadcrumbHeader() {
  const pathName = usePathname();
  // Every app page starts with a "home" crumb (/home); /home itself is just that
  const segments = pathName.split("/").filter(Boolean);
  const paths = segments[0] === "home" ? segments : ["home", ...segments];
  return (
    <div className="flex min-w-0 items-center flex-start">
      <MobileSidebar />
      <Breadcrumb>
        <BreadcrumbList>
          {paths.map((path, index) => (
            <React.Fragment key={index}>
              <BreadcrumbItem>
                <BreadcrumbLink
                  asChild
                  className={
                    index === paths.length - 1
                      ? "capitalize text-foreground coarse:py-2.5"
                      : "capitalize coarse:py-2.5"
                  }
                >
                  <Link
                    href={`/${path}`}
                    aria-current={
                      index === paths.length - 1 ? "page" : undefined
                    }
                  >
                    {path}
                  </Link>
                </BreadcrumbLink>
              </BreadcrumbItem>
              {index !== paths.length - 1 && <BreadcrumbSeparator />}
            </React.Fragment>
          ))}
        </BreadcrumbList>
      </Breadcrumb>
    </div>
  );
}

export default BreadcrumbHeader;
