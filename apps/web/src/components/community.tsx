"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowUpRight, CircleHelp, LogOut, MessageCircle, Send, ShieldCheck, Sparkles } from "lucide-react";
import { Button, Card } from "./ui";

type Member = { id: string; email: string | null; displayName: string; createdAt: string };
type Post = { id: string; type: "question" | "answer"; questionId: string | null; title: string | null; body: string; category: string; authorId: string; authorName: string; createdAt: string };
type CommunityData = { questions: Post[]; answers: Post[] };
type AuthData = { user: Member | null; ready: boolean; providers: { google: boolean; reddit: boolean } };

async function jsonRequest<T>(url: string, init?: RequestInit): Promise<T> {
  const response = await fetch(url, { ...init, headers: { "Content-Type": "application/json", ...init?.headers }, cache: "no-store" });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "The request could not be completed.");
  return data as T;
}

export function CommunityPage() {
  const [data, setData] = useState<CommunityData>({ questions: [], answers: [] });
  const [auth, setAuth] = useState<AuthData>({ user: null, ready: true, providers: { google: false, reddit: false } });
  const [mode, setMode] = useState<"signup" | "login">("login");
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [category, setCategory] = useState("Builds");
  const [answerDrafts, setAnswerDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const refresh = useCallback(async () => {
    try {
      const [community, session] = await Promise.all([
        jsonRequest<CommunityData>("/api/community"),
        jsonRequest<AuthData>("/api/community/auth"),
      ]);
      setData(community);
      setAuth(session);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not load the community.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    const query = new URLSearchParams(window.location.search);
    if (query.get("auth") === "success") setNotice("You are signed in. Welcome to the community.");
    const authError = query.get("authError");
    if (authError === "provider-not-configured") setError("That sign-in provider still needs its client ID and secret in apps/web/.env.local.");
    else if (authError) setError(authError === "oauth-profile" ? "The provider did not return a verified profile." : "Sign-in was not completed. Please try again.");
  }, []);

  async function authenticate(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try {
      if (mode === "signup") {
        const result = await jsonRequest<{ user: Member }>("/api/community/auth/signup", { method: "POST", body: JSON.stringify({ displayName, email, password }) });
        setAuth((current) => ({ ...current, user: result.user }));
        setNotice("Account created. You can now ask questions and post answers.");
      } else {
        const result = await jsonRequest<{ user: Member }>("/api/community/auth/login", { method: "POST", body: JSON.stringify({ email, password }) });
        setAuth((current) => ({ ...current, user: result.user }));
        setNotice("You are signed in.");
      }
      setPassword("");
      window.dispatchEvent(new Event("membership-change"));
    } catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Sign-in failed."); }
    finally { setBusy(false); }
  }

  async function signOut() {
    setBusy(true); setError("");
    try { await jsonRequest("/api/community/auth/logout", { method: "POST", body: "{}" }); await refresh(); window.dispatchEvent(new Event("membership-change")); setNotice("You are signed out."); }
    catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Could not sign out."); }
    finally { setBusy(false); }
  }

  async function askQuestion(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { await jsonRequest("/api/community", { method: "POST", body: JSON.stringify({ title, body, category }) }); setTitle(""); setBody(""); setNotice("Your question is live."); await refresh(); }
    catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Could not post your question."); }
    finally { setBusy(false); }
  }

  async function answerQuestion(questionId: string, event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setError(""); setNotice("");
    try { await jsonRequest(`/api/community/questions/${questionId}/answers`, { method: "POST", body: JSON.stringify({ body: answerDrafts[questionId] ?? "" }) }); setAnswerDrafts((current) => ({ ...current, [questionId]: "" })); setNotice("Your answer is live."); await refresh(); }
    catch (requestError) { setError(requestError instanceof Error ? requestError.message : "Could not post your answer."); }
    finally { setBusy(false); }
  }

  return <div className="wrap inner-page community">
    <header className="page-intro"><div className="mb-2 flex items-center gap-2 text-[11px] font-medium uppercase tracking-[.16em] text-teal-200"><MessageCircle size={14}/> Wraeclast community</div><div className="flex flex-wrap items-end justify-between gap-4"><div><h1 className="text-2xl font-semibold tracking-tight text-zinc-50">Community Q&amp;A</h1><p className="mt-2 max-w-2xl text-sm leading-6 text-zinc-500">Ask about builds, currency exchange, and Path of Exile 2. Anyone can read questions. Sign in to post or reply.</p></div>{auth.user && <div className="flex items-center gap-3 rounded-xl border border-white/[.07] bg-white/[.025] px-3 py-2"><span className="grid h-8 w-8 place-items-center rounded-full bg-teal-300/[.12] text-xs font-semibold text-teal-100">{auth.user.displayName.slice(0,1).toUpperCase()}</span><span className="min-w-0"><span className="block max-w-40 truncate text-xs font-medium text-zinc-200">{auth.user.displayName}</span><span className="block text-[10px] text-zinc-500">Member</span></span><button disabled={busy} onClick={() => void signOut()} aria-label="Sign out" title="Sign out" className="ml-1 rounded-md p-2 text-zinc-500 hover:bg-white/[.06] hover:text-zinc-200"><LogOut size={15}/></button></div>}</div></header>
    {notice && <div role="status" className="mb-4 rounded-lg border border-emerald-300/15 bg-emerald-300/[.06] px-4 py-3 text-xs text-emerald-100">{notice}</div>}
    {error && <div role="alert" className="mb-4 rounded-lg border border-rose-300/15 bg-rose-300/[.06] px-4 py-3 text-xs text-rose-200">{error}<button onClick={() => setError("")} aria-label="Dismiss message" className="float-right px-2">×</button></div>}
    <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="min-w-0">
        {auth.user ? <Card className="mb-4 p-5"><div className="mb-4 flex items-center gap-2"><CircleHelp size={16} className="text-teal-200"/><h2 className="text-sm font-semibold text-zinc-100">Ask the community</h2></div><form onSubmit={(event) => void askQuestion(event)} className="space-y-3"><div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_150px]"><label className="text-[11px] text-zinc-500">Question title<input required minLength={8} maxLength={120} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What do you need help with?" className="mt-1.5 w-full rounded-lg border border-white/[.08] bg-black/20 px-3 py-2.5 text-sm text-zinc-200 outline-none focus:border-teal-200/30"/></label><label className="text-[11px] text-zinc-500">Topic<select value={category} onChange={(event) => setCategory(event.target.value)} className="mt-1.5 w-full rounded-lg border border-white/[.08] bg-[#0c0c0f] px-3 py-2.5 text-xs text-zinc-200">{["Builds", "Economy", "Game help", "Other"].map((item) => <option key={item}>{item}</option>)}</select></label></div><label className="block text-[11px] text-zinc-500">Details<textarea required minLength={20} maxLength={6000} rows={4} value={body} onChange={(event) => setBody(event.target.value)} placeholder="Share your build, current setup, or what you have tried so far…" className="mt-1.5 w-full resize-y rounded-lg border border-white/[.08] bg-black/20 px-3 py-2.5 text-sm leading-6 text-zinc-200 outline-none focus:border-teal-200/30"/></label><div className="flex justify-end"><Button kind="primary" disabled={busy}><Send size={14}/>{busy ? "Posting…" : "Post question"}</Button></div></form></Card> : <Card className="mb-4 flex items-start gap-3 border-teal-200/[.12] p-4"><ShieldCheck size={17} className="mt-0.5 shrink-0 text-teal-200"/><div><h2 className="text-sm font-medium text-zinc-200">Join the discussion</h2><p className="mt-1 text-xs leading-5 text-zinc-500">Browse questions without an account. Sign in or create a free account to ask and answer.</p></div></Card>}
        <div className="mb-3 flex items-center justify-between text-xs text-zinc-500"><span>{data.questions.length} questions</span><span>Community answers</span></div>
        {data.questions.length ? <div className="space-y-3">{data.questions.map((question) => { const replies = data.answers.filter((answer) => answer.questionId === question.id); return <Card key={question.id} className="p-4 sm:p-5"><div className="mb-3 flex flex-wrap items-center gap-2"><span className="rounded-full border border-teal-200/[.12] bg-teal-300/[.05] px-2.5 py-1 text-[10px] text-teal-100">{question.category}</span><span className="text-[10px] text-zinc-600">{new Date(question.createdAt).toLocaleDateString()}</span></div><h2 className="text-base font-semibold leading-6 text-zinc-100">{question.title}</h2><p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-zinc-400">{question.body}</p><div className="mt-4 flex items-center gap-2 border-t border-white/[.06] pt-3 text-[11px] text-zinc-500"><span className="grid h-6 w-6 place-items-center rounded-full bg-white/[.05] text-[10px] text-zinc-300">{question.authorName.slice(0,1).toUpperCase()}</span><span>{question.authorName}</span><span>·</span><span>{replies.length} {replies.length === 1 ? "answer" : "answers"}</span></div>{replies.length > 0 && <div className="mt-3 space-y-2 border-l border-teal-200/15 pl-3">{replies.map((reply) => <div key={reply.id} className="rounded-lg bg-white/[.025] p-3"><div className="mb-1.5 flex items-center gap-2 text-[10px] text-zinc-500"><span className="text-teal-100">{reply.authorName}</span><span>·</span><span>{new Date(reply.createdAt).toLocaleDateString()}</span></div><p className="whitespace-pre-wrap text-xs leading-6 text-zinc-400">{reply.body}</p></div>)}</div>}{auth.user ? <form onSubmit={(event) => void answerQuestion(question.id, event)} className="mt-3 flex flex-col gap-2 sm:flex-row"><textarea aria-label={`Answer: ${question.title}`} required minLength={20} maxLength={4000} rows={2} value={answerDrafts[question.id] ?? ""} onChange={(event) => setAnswerDrafts((current) => ({ ...current, [question.id]: event.target.value }))} placeholder="Write a helpful answer…" className="min-h-11 flex-1 resize-y rounded-lg border border-white/[.08] bg-black/20 px-3 py-2 text-xs leading-5 text-zinc-300 outline-none focus:border-teal-200/30"/><Button disabled={busy} className="self-end sm:self-auto"><Send size={13}/>Answer</Button></form> : <a href="#member-access" className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-teal-100 hover:text-white">Sign in to answer <ArrowUpRight size={13}/></a>}</Card>; })}</div> : <Card className="px-6 py-12 text-center"><span className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-white/[.07] bg-white/[.025]"><MessageCircle size={18} className="text-zinc-400"/></span><h2 className="mt-4 text-sm font-medium text-zinc-200">No questions yet</h2><p className="mx-auto mt-2 max-w-sm text-xs leading-5 text-zinc-500">Start the first Path of Exile 2 discussion. Build help, currency exchange, and campaign questions are all welcome.</p>{!auth.user && <a href="#member-access" className="mt-4 inline-block text-xs font-medium text-teal-100">Sign in or create an account ↗</a>}</Card>}
      </div>
      <aside id="member-access" className="scroll-mt-5 lg:sticky lg:top-5"><Card className="p-5"><div className="mb-4 flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-teal-300/[.09] text-teal-100"><Sparkles size={15}/></span><div><h2 className="text-sm font-semibold text-zinc-100">{auth.user ? "Your membership" : mode === "signup" ? "Create an account" : "Welcome back"}</h2><p className="mt-0.5 text-[10px] text-zinc-600">Free community membership</p></div></div>
        {auth.user ? <div className="rounded-lg border border-white/[.06] bg-white/[.02] p-3"><div className="text-xs font-medium text-zinc-200">Signed in as {auth.user.displayName}</div><p className="mt-1 break-all text-[11px] text-zinc-500">{auth.user.email ?? "Connected with Reddit"}</p><p className="mt-3 text-[11px] leading-5 text-teal-100">You can now ask questions and post answers.</p></div> : <>
          <div className="mb-4 grid grid-cols-2 rounded-lg border border-white/[.06] bg-black/10 p-1"><button onClick={() => { setMode("signup"); setError(""); }} className={`rounded-md px-2 py-2 text-xs transition ${mode === "signup" ? "bg-white/[.08] text-zinc-100" : "text-zinc-500 hover:text-zinc-300"}`}>Create account</button><button onClick={() => { setMode("login"); setError(""); }} className={`rounded-md px-2 py-2 text-xs transition ${mode === "login" ? "bg-white/[.08] text-zinc-100" : "text-zinc-500 hover:text-zinc-300"}`}>Sign in</button></div>
          {!auth.ready && <p className="mb-3 rounded-lg border border-amber-200/10 bg-amber-200/[.04] p-3 text-[11px] leading-5 text-amber-100">Email sign-in is currently unavailable.</p>}
          <form onSubmit={(event) => void authenticate(event)} className="space-y-3">{mode === "signup" && <label className="block text-[10px] text-zinc-500">Display name<input autoComplete="nickname" required minLength={2} maxLength={40} value={displayName} onChange={(event) => setDisplayName(event.target.value)} placeholder="Exile name" className="mt-1.5 w-full rounded-lg border border-white/[.08] bg-black/20 px-3 py-2.5 text-xs text-zinc-200 outline-none focus:border-teal-200/30"/></label>}<label className="block text-[10px] text-zinc-500">Email<input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(event) => setEmail(event.target.value)} placeholder="you@example.com" className="mt-1.5 w-full rounded-lg border border-white/[.08] bg-black/20 px-3 py-2.5 text-xs text-zinc-200 outline-none focus:border-teal-200/30"/></label><label className="block text-[10px] text-zinc-500">Password<input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={mode === "signup" ? 12 : 1} maxLength={200} value={password} onChange={(event) => setPassword(event.target.value)} placeholder={mode === "signup" ? "At least 12 characters" : "Your password"} className="mt-1.5 w-full rounded-lg border border-white/[.08] bg-black/20 px-3 py-2.5 text-xs text-zinc-200 outline-none focus:border-teal-200/30"/></label><Button kind="primary" disabled={busy || !auth.ready} className="mt-1 w-full">{busy ? "Please wait…" : mode === "signup" ? "Create free account" : "Sign in"}</Button></form>
          <div className="my-4 flex items-center gap-3 text-[9px] uppercase tracking-wider text-zinc-700"><span className="h-px flex-1 bg-white/[.06]"/>or continue with<span className="h-px flex-1 bg-white/[.06]"/></div>
          <div className="grid grid-cols-2 gap-2"><a aria-disabled={!auth.providers.google} href={auth.providers.google ? "/api/community/oauth/google" : undefined} onClick={(event) => { if (!auth.providers.google) event.preventDefault(); }} className={`rounded-lg border px-3 py-2.5 text-center text-xs transition ${auth.providers.google ? "border-white/[.08] bg-white/[.025] text-zinc-300 hover:bg-white/[.06]" : "cursor-not-allowed border-white/[.05] bg-white/[.01] text-zinc-700"}`}>Google</a><a aria-disabled={!auth.providers.reddit} href={auth.providers.reddit ? "/api/community/oauth/reddit" : undefined} onClick={(event) => { if (!auth.providers.reddit) event.preventDefault(); }} className={`rounded-lg border px-3 py-2.5 text-center text-xs transition ${auth.providers.reddit ? "border-white/[.08] bg-white/[.025] text-zinc-300 hover:bg-white/[.06]" : "cursor-not-allowed border-white/[.05] bg-white/[.01] text-zinc-700"}`}>Reddit</a></div>
          {(!auth.providers.google || !auth.providers.reddit) && <p className="mt-2 text-[10px] leading-4 text-zinc-600">Some sign-in providers are currently unavailable.</p>}
          <p className="mt-4 border-t border-white/[.06] pt-3 text-[10px] leading-5 text-zinc-600">A password is required only for email accounts. Google and Reddit handle sign-in on their own sites.</p>
        </>}
      </Card></aside>
    </div>
  </div>;
}
