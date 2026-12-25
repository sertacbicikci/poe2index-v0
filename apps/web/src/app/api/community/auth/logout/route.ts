import { NextResponse } from "next/server";
import { allowsSameOriginMutation, expiredSessionCookieOptions, sessionCookieName } from "@/lib/community-store";

export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const response = NextResponse.json({ ok: true });
  response.cookies.set(sessionCookieName(), "", expiredSessionCookieOptions());
  return response;
}
