import "server-only";
import mongoose from "mongoose";
import { env } from "./env";

// In development, Next.js reloads modules on every change. Keeping the connection on
// globalThis stops each reload from opening a new connection pool.
type MongooseCache = { conn: typeof mongoose | null; promise: Promise<typeof mongoose> | null };

const globalForMongoose = globalThis as unknown as { mongoose?: MongooseCache };
const cached = (globalForMongoose.mongoose ??= { conn: null, promise: null });

export async function connectDB() {
  if (cached.conn) return cached.conn;

  cached.promise ??= mongoose.connect(env.MONGODB_URI, {
    // Fail fast instead of queueing queries while disconnected.
    bufferCommands: false,
    serverSelectionTimeoutMS: 5000,
  });

  try {
    cached.conn = await cached.promise;
  } catch (error) {
    cached.promise = null; // let the next call retry
    throw error;
  }
  return cached.conn;
}
