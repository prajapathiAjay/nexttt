import "server-only";
import { z } from "zod";

// Validate environment variables once at startup, so a missing or malformed value
// fails loudly here instead of as a confusing error deep inside a request.
const schema = z.object({
  MONGODB_URI: z.string().startsWith("mongodb", "MONGODB_URI must be a mongodb:// or mongodb+srv:// URL"),
  SESSION_SECRET: z.string().min(32, "SESSION_SECRET must be at least 32 characters"),
  NEXT_PUBLIC_APP_URL: z.url().default("http://localhost:3000"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", z.flattenError(parsed.error).fieldErrors);
  throw new Error("Invalid environment variables. Check .env.local against .env.example.");
}

export const env = parsed.data;
