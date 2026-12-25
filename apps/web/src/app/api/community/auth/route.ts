import { NextResponse } from "next/server";
import { getSessionUser, hasSessionSecret, publicUser } from "@/lib/community-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const user = await getSessionUser(request);
  return NextResponse.json({
    user: user ? publicUser(user) : null,
    ready: hasSessionSecret(),
    providers: {
      google: Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET),
      reddit: Boolean(process.env.REDDIT_CLIENT_ID && process.env.REDDIT_CLIENT_SECRET),
    },
  }, { headers: { "Cache-Control": "private, no-store" } });
}
