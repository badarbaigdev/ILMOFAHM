import {
  checkRateLimit,
  type RateLimitResult,
} from "@/features/school-applications/rate-limit";

export { checkRateLimit, type RateLimitResult };

export function buildMarketingLeadRateLimitKey(parts: {
  ip: string | null;
  email: string;
  kind: string;
}): string {
  const ip = (parts.ip ?? "unknown").slice(0, 64);
  const email = parts.email.trim().toLowerCase().slice(0, 254);
  const kind = parts.kind.slice(0, 32);
  return `marketing-lead:${kind}:${ip}:${email}`;
}
