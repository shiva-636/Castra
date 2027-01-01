import { prisma } from "./prisma";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAt: Date;
}

export async function checkRateLimit(
  bucketKey: string,
  maxRequests: number,
  windowMs = 60_000
): Promise<RateLimitResult> {
  const now = new Date();
  const windowBucket = Math.floor(now.getTime() / windowMs);
  const key = `${bucketKey}:${windowBucket}`;
  const expiresAt = new Date((windowBucket + 1) * windowMs);

  try {
    const existing = await prisma.rateLimitEvent.upsert({
      where: { key },
      update: { count: { increment: 1 } },
      create: { key, count: 1, windowStart: now, expiresAt },
    });

    // Probabilistic cleanup of expired buckets
    if (Math.random() < 0.05) {
      prisma.rateLimitEvent.deleteMany({ where: { expiresAt: { lt: now } } }).catch(() => {});
    }

    return {
      allowed: existing.count <= maxRequests,
      remaining: Math.max(0, maxRequests - existing.count),
      resetAt: expiresAt,
    };
  } catch {
    // Fail open on transient DB hiccup so legitimate traffic isn't permanently blocked
    return { allowed: true, remaining: maxRequests, resetAt: expiresAt };
  }
}
