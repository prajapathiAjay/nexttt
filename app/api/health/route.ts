import mongoose from "mongoose";
import { connection } from "next/server";
import { connectDB } from "@/lib/db";

/**
 * GET /api/health: used by uptime monitors and load balancers.
 * 200 when the app can reach the database, 503 when it can't.
 */
export async function GET() {
  await connection(); // always check live, never serve a cached or prerendered answer
  try {
    await connectDB();
    await mongoose.connection.db?.admin().ping();
    return Response.json({ status: "ok", database: "up", uptimeSeconds: Math.round(process.uptime()) });
  } catch {
    return Response.json({ status: "error", database: "down" }, { status: 503 });
  }
}
