import { createHash, timingSafeEqual } from "node:crypto";
import { runFollowups } from "@/lib/followups";

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET;
  const authorization = request.headers.get("authorization");
  if (!secret || !authorization?.startsWith("Bearer ")) {
    return false;
  }

  const supplied = authorization.slice("Bearer ".length);
  const expectedDigest = createHash("sha256").update(secret).digest();
  const suppliedDigest = createHash("sha256").update(supplied).digest();
  return timingSafeEqual(expectedDigest, suppliedDigest);
}

export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ ok: false, error: "Unauthorized." }, { status: 401 });
  }

  try {
    const summary = await runFollowups();
    return Response.json({ ok: true, ...summary });
  } catch (error) {
    console.error(
      "Failed to run scheduled follow-ups:",
      error instanceof Error ? error.message : "Unknown follow-up error.",
    );
    return Response.json(
      { ok: false, error: "Unable to run follow-ups right now." },
      { status: 500 },
    );
  }
}
