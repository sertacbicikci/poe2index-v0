import { NextRequest, NextResponse } from "next/server";
import { createSession, hasSessionSecret, sessionCookieName, sessionCookieOptions, upsertOAuthUser } from "@/lib/community-store";

export const runtime = "nodejs";

function finish(siteUrl: string, status: string, userId?: string) {
  const response = NextResponse.redirect(new URL(`/community?${status}`, siteUrl));
  response.cookies.set("poe2_oauth_state", "", { httpOnly: true, secure: new URL(siteUrl).protocol === "https:", sameSite: "lax", path: "/api/community/oauth", maxAge: 0 });
  response.cookies.set("poe2_google_pkce", "", { httpOnly: true, secure: new URL(siteUrl).protocol === "https:", sameSite: "lax", path: "/api/community/oauth/google/callback", maxAge: 0 });
  if (userId) response.cookies.set(sessionCookieName(), createSession(userId), sessionCookieOptions());
  return response;
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const siteUrl = process.env.COMMUNITY_SITE_URL;
  if (!siteUrl || !hasSessionSecret() || !["google", "reddit"].includes(provider)) return NextResponse.redirect(new URL("/community?authError=provider-not-configured", siteUrl || request.nextUrl.origin));
  const state = request.nextUrl.searchParams.get("state");
  const stateCookie = request.cookies.get("poe2_oauth_state")?.value;
  const code = request.nextUrl.searchParams.get("code");
  if (!state || !stateCookie || state !== stateCookie || !code) return finish(siteUrl, "authError=oauth-cancelled");
  try {
    const callback = new URL(`/api/community/oauth/${provider}/callback`, siteUrl).toString();
    const tokenEndpoint = provider === "google" ? "https://oauth2.googleapis.com/token" : "https://www.reddit.com/api/v1/access_token";
    const clientId = provider === "google" ? process.env.GOOGLE_CLIENT_ID! : process.env.REDDIT_CLIENT_ID!;
    const clientSecret = provider === "google" ? process.env.GOOGLE_CLIENT_SECRET! : process.env.REDDIT_CLIENT_SECRET!;
    const tokenBody = new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: callback, client_id: clientId, client_secret: clientSecret });
    if (provider === "google") {
      const verifier = request.cookies.get("poe2_google_pkce")?.value;
      if (!verifier) return finish(siteUrl, "authError=oauth-expired");
      tokenBody.set("code_verifier", verifier);
    }
    const tokenResponse = await fetch(tokenEndpoint, {
      method: "POST",
      headers: provider === "reddit" ? { "Content-Type": "application/x-www-form-urlencoded", Authorization: `Basic ${Buffer.from(`${clientId}:${clientSecret}`).toString("base64")}`, "User-Agent": process.env.REDDIT_USER_AGENT || "web:poe2-companion-hub:v1.0" } : { "Content-Type": "application/x-www-form-urlencoded" },
      body: tokenBody,
      cache: "no-store",
    });
    if (!tokenResponse.ok) return finish(siteUrl, "authError=oauth-failed");
    const token = await tokenResponse.json() as { access_token?: string };
    if (!token.access_token) return finish(siteUrl, "authError=oauth-failed");
    const profileResponse = provider === "google"
      ? await fetch("https://openidconnect.googleapis.com/v1/userinfo", { headers: { Authorization: `Bearer ${token.access_token}` }, cache: "no-store" })
      : await fetch("https://oauth.reddit.com/api/v1/me", { headers: { Authorization: `Bearer ${token.access_token}`, "User-Agent": process.env.REDDIT_USER_AGENT || "web:poe2-companion-hub:v1.0" }, cache: "no-store" });
    if (!profileResponse.ok) return finish(siteUrl, "authError=oauth-failed");
    const profile = await profileResponse.json() as { sub?: string; id?: string; email?: string; email_verified?: boolean; name?: string; preferred_username?: string; picture?: string; icon_img?: string };
    const subject = provider === "google" ? profile.sub : profile.id;
    if (!subject || (provider === "google" && (!profile.email || profile.email_verified !== true))) return finish(siteUrl, "authError=oauth-profile");
    const user = await upsertOAuthUser(provider as "google" | "reddit", subject, profile.name || profile.preferred_username || (provider === "reddit" ? "Reddit Exile" : "Player"), profile.email || null);
    return finish(siteUrl, "auth=success", user.id);
  } catch {
    return finish(siteUrl, "authError=oauth-failed");
  }
}
