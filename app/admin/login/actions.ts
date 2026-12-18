"use server";

import { createHash, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import {
  createSessionToken,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
} from "@/lib/session";
import {
  checkLoginThrottle,
  clearLoginAttempts,
  recordFailedLoginAttempt,
} from "@/lib/login-throttle";

const tooManyAttemptsError = "Too many attempts. Try again in 15 minutes.";

const loginSchema = z.object({
  password: z.string().min(1, "Enter the admin password."),
});

export type LoginState = {
  error?: string;
};

export async function login(
  _previousState: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    password: formData.get("password"),
  });
  if (!parsed.success) {
    return { error: "Enter the admin password." };
  }

  const adminPassword = process.env.ADMIN_PASSWORD;
  if (!adminPassword) {
    throw new Error("ADMIN_PASSWORD must be configured.");
  }

  const throttle = await checkLoginThrottle();
  if (!throttle.allowed) {
    return { error: tooManyAttemptsError };
  }

  const submittedDigest = createHash("sha256")
    .update(parsed.data.password)
    .digest();
  const expectedDigest = createHash("sha256").update(adminPassword).digest();
  if (!timingSafeEqual(submittedDigest, expectedDigest)) {
    if (!(await recordFailedLoginAttempt(throttle.ipHash))) {
      return { error: tooManyAttemptsError };
    }

    return { error: "That password is not correct." };
  }

  if (!(await clearLoginAttempts(throttle.ipHash))) {
    return { error: tooManyAttemptsError };
  }

  const sessionToken = await createSessionToken();
  const expires = new Date(Date.now() + SESSION_MAX_AGE_SECONDS * 1000);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, sessionToken, {
    expires,
    httpOnly: true,
    maxAge: SESSION_MAX_AGE_SECONDS,
    path: "/admin",
    sameSite: "strict",
    secure: process.env.NODE_ENV === "production",
  });

  redirect("/admin");
}
