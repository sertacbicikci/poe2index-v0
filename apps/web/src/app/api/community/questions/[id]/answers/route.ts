import { NextResponse } from "next/server";
import { allowsSameOriginMutation, getSessionUser, newUserId, updateDatabase } from "@/lib/community-store";

export const runtime = "nodejs";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!allowsSameOriginMutation(request)) return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403 });
  const user = await getSessionUser(request);
  if (!user) return NextResponse.json({ error: "Sign in to answer a question." }, { status: 401 });
  const { id } = await params;
  let body: { body?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter an answer." }, { status: 400 }); }
  const text = typeof body.body === "string" ? body.body.trim().slice(0, 4000) : "";
  if (text.length < 20) return NextResponse.json({ error: "Use at least 20 characters for your answer." }, { status: 400 });
  const answer = await updateDatabase((database) => {
    const question = database.posts.find((post) => post.id === id && post.type === "question");
    if (!question) return null;
    const post = { id: newUserId(), type: "answer" as const, questionId: id, title: null, body: text, category: question.category, authorId: user.id, authorName: user.displayName, createdAt: new Date().toISOString() };
    database.posts.push(post);
    return post;
  });
  if (!answer) return NextResponse.json({ error: "Question not found." }, { status: 404 });
  return NextResponse.json({ answer }, { status: 201 });
}
