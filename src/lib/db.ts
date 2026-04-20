import mongoose from "mongoose";

const MONGODB_URI = process.env.MONGODB_URI!;

/**
 * In Next.js dev mode, the server hot-reloads on every file change.
 * Without this cache, each reload creates a new DB connection and you'd
 * hit MongoDB's connection limit fast.
 *
 * We store the connection on `global` — it survives hot reloads.
 */
type MongooseCache = {
  conn: typeof mongoose | null;
  promise: Promise<typeof mongoose> | null;
};

const globalWithMongoose = global as typeof global & { _mongoose?: MongooseCache };

if (!globalWithMongoose._mongoose) {
  globalWithMongoose._mongoose = { conn: null, promise: null };
}

const cache = globalWithMongoose._mongoose;

export async function connectDB() {
  // Already connected and socket is alive — return immediately
  if (cache.conn && mongoose.connection.readyState === 1) return cache.conn;

  // Stale connection (SSL drop, network hiccup) — clear cache and reconnect
  if (cache.conn && mongoose.connection.readyState !== 1) {
    cache.conn = null;
    cache.promise = null;
  }

  // Connection in progress — wait for it instead of opening a new one
  if (!cache.promise) {
    cache.promise = mongoose.connect(MONGODB_URI, {
      bufferCommands: false,
      serverSelectionTimeoutMS: 10000,
      socketTimeoutMS: 45000,
    });
  }

  try {
    cache.conn = await cache.promise;
  } catch (err) {
    cache.promise = null; // allow retry on next request
    throw err;
  }
  return cache.conn;
}
