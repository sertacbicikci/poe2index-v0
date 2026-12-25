import { NextResponse } from "next/server";
import { allowAttempt, allowsSameOriginMutation, createPasswordHash, createSession, hasSessionSecret, newUserId, publicUser, sessionCookieName, sessionCookieOptions, updateDatabase } from "@/lib/community-store";

export const runtime = "nodejs";

export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  if (!hasSessionSecret()) return NextResponse.json({ error: "Community sign-in is not configured yet." }, { status: 503 });
  const key = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "local";
  if (!allowAttempt(`signup:${key}`, 5)) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes and try again." }, { status: 429 });
  let body: { email?: string; password?: string; displayName?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter your name, email, and password." }, { status: 400 }); }
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const password = typeof body.password === "string" ? body.password : "";
  const displayName = typeof body.displayName === "string" ? body.displayName.trim().slice(0, 40) : "";
  if (!/^\S+@\S+\.\S+$/.test(email) || email.length > 254) return NextResponse.json({ error: "Enter a valid email address." }, { status: 400 });
  if (password.length < 12 || password.length > 200) return NextResponse.json({ error: "Use a password between 12 and 200 characters." }, { status: 400 });
  if (displayName.length < 2) return NextResponse.json({ error: "Choose a display name with at least 2 characters." }, { status: 400 });
  const passwordFields = await createPasswordHash(password);
  const user = await updateDatabase((database) => {
    if (database.users.some((item) => item.email?.toLowerCase() === email)) return null;
    const created = { id: newUserId(), email, displayName, createdAt: new Date().toISOString(), ...passwordFields };
    database.users.push(created);
    return created;
  });
  if (!user) return NextResponse.json({ error: "An account with this email already exists. Try signing in." }, { status: 409 });
  const response = NextResponse.json({ user: publicUser(user) }, { status: 201 });
  response.cookies.set(sessionCookieName(), createSession(user.id), sessionCookieOptions());
  return response;
}
