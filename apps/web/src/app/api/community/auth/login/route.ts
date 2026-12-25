import { NextResponse } from "next/server";
import { allowAttempt, allowsSameOriginMutation, createSession, getDatabase, hasSessionSecret, publicUser, sessionCookieName, sessionCookieOptions, verifyPassword } from "@/lib/community-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  if (!hasSessionSecret()) return NextResponse.json({ error: "Community sign-in is not configured yet." }, { status: 503 });
  let body: { email?: string; password?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your email and password." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const forwardedFor = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allowAttempt(`login:${forwardedFor}:${email}`, 8)) return NextResponse.json({ error: "Too many sign-in attempts. Please wait a few minutes and try again." }, { status: 429 });
  const user = (await getDatabase()).users.find((item) => item.email?.toLowerCase() === email);
  if (!user || !(await verifyPassword(password, user))) return NextResponse.json({ error: "Email or password is incorrect." }, { status: 401 });
  const response = NextResponse.json({ user: publicUser(user) });
  response.cookies.set(sessionCookieName(), createSession(user.id), sessionCookieOptions());
  return response;
}
