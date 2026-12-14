import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import React from "react";

// Own title instead of the homepage's; never indexed
export const metadata: Metadata = {
  title: "Page not found",
  description: "This page does not exist or needs you to sign in.",
  robots: { index: false, follow: true },
};

function NotFoundPage() {
  return (
    <div className="flex flex-col items-center justify-center min-h-screen p-4">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-primary mb-4">404</h1>
        <h2 className="text-2xl font-semibold mb-4">Page not found</h2>
        <p className=" text-muted-foreground mb-8 max-w-md">
          Don&apos;t worry, even the best data sometimes gets lost in the
          internet.
        </p>
        <div className="flex flex-col sm:flex-row justify-center gap-4">
          <Link
            href={"/"}
            className="flex items-center justify-center px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/80 transition-colors"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to home
          </Link>
        </div>
      </div>
      <footer className="mt-12 text-center text-sm text-muted-foreground">
        If you believe this is an error, please contact support.
      </footer>
    </div>
  );
}
export default NotFoundPage;
