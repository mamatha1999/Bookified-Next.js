import mongoose from "mongoose";

const URI = process.env.MONGODB_URI;

if (!URI) {
  throw new Error("Please define the MONGODB_URI environment variable");
}

declare global {
  var mongooseCache: {
    conn: typeof mongoose | null;
    promise: Promise<typeof mongoose> | null;
  };
}

const cache = global.mongooseCache ?? {
  conn: null,
  promise: null,
};

global.mongooseCache = cache;

export async function connectToDatabase() {
  if (cache.conn) return cache.conn;

  if (!cache.promise) {
    cache.promise = mongoose.connect(URI!, {
      bufferCommands: false,
    });
  }

  try {
    cache.conn = await cache.promise;
    console.info("Connected to MongoDB");
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    console.error("Error connecting to MongoDB:", error);
    throw error;
  }
}
