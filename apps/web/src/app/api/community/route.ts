import { NextResponse } from "next/server";
import { allowsSameOriginMutation, getDatabase, getSessionUser, newUserId, updateDatabase } from "@/lib/community-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const database = await getDatabase();
  const questions = database.posts.filter((post) => post.type === "question").sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 100);
  const answers = database.posts.filter((post) => post.type === "answer");
  return NextResponse.json({ questions, answers }, { headers: { "Cache-Control": "private, no-store" } });
}

export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Sign in to ask a question." }, { status: 401 });
  let body: { title?: string; body?: string; category?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter a title and question." }, { status: 400 }); }
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
  const text = typeof body.body === "string" ? body.body.trim().slice(0, 6000) : "";
  const categories = ["Builds", "Economy", "Game help", "Other"] as const;
  const category = categories.find((item) => item === body.category) ?? "Other";
  if (title.length < 8 || text.length < 20) return NextResponse.json({ error: "Use at least 8 characters for the title and 20 for the question." }, { status: 400 });
  const question = await updateDatabase((database) => {
    const post = { id: newUserId(), type: "question" as const, questionId: null, title, body: text, category, authorId: user.id, authorName: user.displayName, createdAt: new Date().toISOString() };
    database.posts.push(post);
    return post;
  });
  return NextResponse.json({ question }, { status: 201 });
}
