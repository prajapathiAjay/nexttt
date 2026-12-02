"use client";

import { catchError, type ErrorInfo } from "next/error";

/**
 * A component-level error boundary. error.tsx handles a whole route segment;
 * catchError() lets one widget fail on its own while the rest of the page keeps working.
 * retry() re-fetches the data on the server and re-renders just this part.
 */
function WidgetError({ title }: { title: string }, { retry }: ErrorInfo) {
  return (
    <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center">
      <p className="text-sm font-medium text-rose-800">{title}</p>
      <button
        type="button"
        onClick={() => retry()}
        className="mt-3 text-sm font-medium text-rose-700 underline hover:text-rose-900"
      >
        Try again
      </button>
    </div>
  );
}

export const WidgetErrorBoundary = catchError(WidgetError);
