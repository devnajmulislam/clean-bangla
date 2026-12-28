"use client";

import { AlertTriangle, RotateCcw } from "lucide-react";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body className="flex min-h-screen items-center justify-center bg-[#f8fbf8] px-4 font-sans text-[#0f1f11] dark:bg-[#0c140e] dark:text-[#ecf5ed]">
        <div className="w-full max-w-md rounded-2xl border border-[#d8e4d8] bg-white p-8 text-center shadow-sm dark:border-[#253b28] dark:bg-[#131f16]">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-red-50 text-red-600 dark:bg-red-950/50 dark:text-red-400">
            <AlertTriangle className="h-6 w-6" />
          </div>
          <h1 className="mt-4 text-2xl font-bold">Application Error</h1>
          <p className="mt-2 text-sm text-[#4c624e] dark:text-[#9db59f]">
            CleanBangla encountered a critical error. Please reload the page to
            continue.
          </p>
          <button
            type="button"
            onClick={reset}
            className="mt-6 inline-flex items-center justify-center gap-2 rounded-xl bg-[#016300] px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-[#014d00]"
          >
            <RotateCcw className="h-4 w-4" />
            Reload
          </button>
        </div>
      </body>
    </html>
  );
}
