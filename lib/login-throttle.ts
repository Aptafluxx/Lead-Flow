import "server-only";

import { createHmac } from "node:crypto";
import { headers } from "next/headers";
import { createSupabaseAdminClient } from "@/lib/supabase";

const fifteenMinutesMs = 15 * 60 * 1000;
const oneHourMs = 60 * 60 * 1000;
const oneDayMs = 24 * oneHourMs;

type LoginThrottleCheck =
  | { allowed: true; ipHash: string }
  | { allowed: false };

function hashClientIp(ip: string) {
  const sessionSecret = process.env.SESSION_SECRET;
  if (!sessionSecret) {
    throw new Error("SESSION_SECRET must be configured for login throttling.");
  }

  return createHmac("sha256", sessionSecret).update(ip).digest("hex");
}

function getClientIp(requestHeaders: Headers) {
  const realIp = requestHeaders.get("x-real-ip")?.trim();
  const forwardedIp = requestHeaders
    .get("x-forwarded-for")
    ?.split(",")[0]
    ?.trim();

  return realIp || forwardedIp || "unknown";
}

function warnUnavailable() {
  console.warn("Login throttle unavailable; refusing login.");
}

export async function checkLoginThrottle(): Promise<LoginThrottleCheck> {
  try {
    const ipHash = hashClientIp(getClientIp(await headers()));
    const now = Date.now();
    const fifteenMinutesAgo = new Date(now - fifteenMinutesMs).toISOString();
    const oneHourAgo = new Date(now - oneHourMs).toISOString();
    const supabase = createSupabaseAdminClient();
    const [ipAttempts, globalAttempts] = await Promise.all([
      supabase
        .from("login_attempts")
        .select("id", { count: "exact", head: true })
        .eq("ip_hash", ipHash)
        .gte("created_at", fifteenMinutesAgo),
      supabase
        .from("login_attempts")
        .select("id", { count: "exact", head: true })
        .gte("created_at", oneHourAgo),
    ]);

    if (ipAttempts.error || globalAttempts.error) {
      warnUnavailable();
      return { allowed: false };
    }

    if ((ipAttempts.count ?? 0) >= 5 || (globalAttempts.count ?? 0) >= 30) {
      return { allowed: false };
    }

    return { allowed: true, ipHash };
  } catch {
    warnUnavailable();
    return { allowed: false };
  }
}

export async function recordFailedLoginAttempt(ipHash: string) {
  try {
    const supabase = createSupabaseAdminClient();
    const { error: insertError } = await supabase
      .from("login_attempts")
      .insert({ ip_hash: ipHash });

    if (insertError) {
      warnUnavailable();
      return false;
    }

    const expiredBefore = new Date(Date.now() - oneDayMs).toISOString();
    const { error: deleteError } = await supabase
      .from("login_attempts")
      .delete()
      .lt("created_at", expiredBefore);

    if (deleteError) {
      warnUnavailable();
      return false;
    }

    return true;
  } catch {
    warnUnavailable();
    return false;
  }
}

export async function clearLoginAttempts(ipHash: string) {
  try {
    const { error } = await createSupabaseAdminClient()
      .from("login_attempts")
      .delete()
      .eq("ip_hash", ipHash);

    if (error) {
      warnUnavailable();
      return false;
    }

    return true;
  } catch {
    warnUnavailable();
    return false;
  }
}
