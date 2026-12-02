// Runs once when the server starts (not per request). The usual place to set up
// monitoring (Sentry, OpenTelemetry) or warm up connections.
export async function register() {
  // Only in the Node.js server runtime; mongoose doesn't run on the Edge runtime.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { connectDB } = await import("./lib/db");
    try {
      await connectDB();
      console.log("[taskflow] connected to MongoDB");
    } catch (error) {
      // Don't crash on boot: /api/health will report the problem and requests will retry.
      console.error("[taskflow] could not connect to MongoDB on startup", error);
    }
  }
}

// Called for every uncaught server error (render, Route Handler, Server Action, proxy).
export async function onRequestError(error: unknown, request: { path: string; method: string }) {
  // In production you'd forward this to your error tracker.
  console.error(`[taskflow] ${request.method} ${request.path} failed:`, error);
}
