import { NextRequest, NextResponse } from "next/server";
import { createHash, randomBytes } from "node:crypto";

export const runtime = "nodejs";

function providerReady(provider: string) {
  return provider === "google"
    ? Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET)
    : provider === "reddit" && Boolean(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET);
}

export async function GET(request: NextRequest, { params }: { params: Promise<{ provider: string }> }) {
  const { provider } = await params;
  const siteUrl = process.env.COMMUNITY_SITE_URL;
  if (!siteUrl || !["google", "reddit"].includes(provider) || !providerReady(provider)) {
    const target = new URL("/community?authError=provider-not-configured", siteUrl || request.nextUrl.origin);
    return NextResponse.redirect(target);
  }
  const state = randomBytes(32).toString("base64url");
  const callback = new URL(`/api/community/oauth/${provider}/callback`, siteUrl).toString();
  const authorize = new URL(provider === "google" ? "https://accounts.google.com/o/oauth2/v2/auth" : "https://www.reddit.com/api/v1/authorize");
  authorize.searchParams.set("client_id", provider === "google" ? process.env.GOOGLE_CLIENT_ID! : process.env.REDDIT_CLIENT_ID!);
  authorize.searchParams.set("response_type", "code");
  authorize.searchParams.set("redirect_uri", callback);
  authorize.searchParams.set("state", state);
  if (provider === "google") {
    const verifier = randomBytes(48).toString("base64url");
    authorize.searchParams.set("scope", "openid email profile");
    authorize.searchParams.set("code_challenge", createHash("sha256").update(verifier).digest("base64url"));
    authorize.searchParams.set("code_challenge_method", "S256");
    const response = NextResponse.redirect(authorize);
    response.cookies.set("poe2_google_pkce", verifier, { httpOnly: true, secure: new URL(siteUrl).protocol === "https:", sameSite: "lax", path: "/api/community/oauth/google/callback", maxAge: 600 });
    response.cookies.set("poe2_oauth_state", state, { httpOnly: true, secure: new URL(siteUrl).protocol === "https:", sameSite: "lax", path: "/api/community/oauth", maxAge: 600 });
    return response;
  }
  authorize.searchParams.set("scope", "identity");
  authorize.searchParams.set("duration", "temporary");
  const response = NextResponse.redirect(authorize);
  response.cookies.set("poe2_oauth_state", state, { httpOnly: true, secure: new URL(siteUrl).protocol === "https:", sameSite: "lax", path: "/api/community/oauth", maxAge: 600 });
  return response;
}
