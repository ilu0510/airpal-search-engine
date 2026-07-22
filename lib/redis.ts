import { Redis } from "@upstash/redis";

const url = process.env.UPSTASH_REDIS_REST_URL;
const token = process.env.UPSTASH_REDIS_REST_TOKEN;

/**
 * One Upstash client for the whole server — IP rate limiting and the question
 * log both draw on it, so the connection settings can never drift apart.
 *
 * `null` when the env vars are absent, so local development still runs without
 * a Redis instance. Every caller must handle null rather than assume a client.
 */
export const redis =
  url && token
    ? new Redis({
        url,
        token,
        // The SDK default is 5 retries with exponential backoff. Callers here
        // sit in the request path of a live demo, and both of them degrade
        // gracefully when Redis is unavailable — so failing fast is worth far
        // more than succeeding slowly. One quick retry absorbs a blip; anything
        // beyond that just makes an outage feel like a hang.
        retry: { retries: 1, backoff: () => 100 },
      })
    : null;

/** True when Upstash is configured. Lets callers warn once, at module load. */
export const REDIS_CONFIGURED = redis !== null;
