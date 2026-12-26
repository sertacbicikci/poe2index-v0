import {
  allowAttempt,
  allowsSameOriginMutation,
  getSessionUser,
  newUserId,
  updateDatabase,
} from "@/lib/community-store";
import {
  closed,
  fields,
  names,
  starters,
  type Category,
  type Thread,
} from "@/lib/forum";

import { createHash } from "node:crypto";
import { writable } from "@/lib/redis";

class Invalid extends Error {}
function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Invalid(message);
}
export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request))
    return Response.json({ error: "Invalid origin." }, { status: 403 });
  const user = await getSessionUser(request);
  if (!writable) return Response.json({ error: "Storage unavailable." }, { status: 503 });
  const ip = request.headers.get("x-vercel-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const guestId = "guest:" + createHash("sha256").update(ip).digest("hex");
  const uid = user?.id ?? guestId;
  if (!allowAttempt("forum:" + uid, user ? 30 : 8))
    return Response.json(
      { error: "Please wait a few minutes." },
      { status: 429 },
    );
  try {
    const form = await request.formData();
    const get = (key: string) => String(form.get(key) ?? "").trim();
    const action = get("action");
    check(user || action === "thread" || action === "reply", "Sign in to vote or mark solutions.");
    const nickname = get("nickname").normalize("NFKC");
    if (!user) check(/^[\p{L}\p{N} _.-]{2,24}$/u.test(nickname) && !/admin|moderator|poe2index|staff|editorial|support/i.test(nickname), "Choose a nickname of 2–24 characters without reserved names.");
    const authorName = user?.displayName ?? nickname + " · Guest";
    const category = get("category") as Category;
    const body = get("body"),
      title = get("title");
    const id = await updateDatabase((db) => {
      const threads = (db.threads ??= starters());
      const time = Date.now();
      const entry = {
        id: newUserId(),
        uid: uid,
        name: authorName,
        body,
        time,
      };
      const target = threads.find((t) => t.id === get("id"));
      if (action === "thread" || action === "reply") {
        check(
          body.length >= 10 && body.length <= 5000,
          "Write 10–5,000 characters.",
        );
        if (!user) check(!/https?:|www\.|[\w-]+\.[a-z]{2,}\b/i.test([title, body, ...form.getAll("field").filter((_,i)=> !(action === "thread" && category === "Build Clinic" && i === 3))].join(" ")), "Guest posts cannot contain promotional links.");
        const recent = threads
          .flatMap((t) => [t, ...t.replies])
          .filter((e) => e.uid === uid && time - e.time < 300000);
        check(
          recent.length < (user ? 6 : 3) && !recent.some((e) => e.body === body),
          "Please wait before posting again.",
        );
        if (
          ["Market", "Services"].includes(
            action === "thread" ? category : (target?.category ?? ""),
          ) &&
          (!user || time - Date.parse(user.createdAt) < 86400000)
        ) {
          check(
            !/https?:|www\.|[\w-]+\.[a-z]{2,}\b/i.test(
              [title, body, authorName, ...form.getAll("field")].join(
                " ",
              ),
            ),
            "Links in Market and Services unlock after 24 hours.",
          );
        }
      }
      if (action === "thread") {
        check(threads.length < 2000, "Forum capacity reached.");
        check(
          names.includes(category) && title.length >= 8 && title.length <= 120,
          "Choose a category and a title of 8–120 characters.",
        );
        const details = form.getAll("field").map((v) => String(v).trim());
        check(
          details.length === fields[category].length,
          "Check the template fields.",
        );
        details.forEach((value, i) => {
          const label = fields[category][i]!;
          check(
            value.length > 0 &&
              value.length <= (label.startsWith("Item text") ? 4000 : 180),
            "Check " + label,
          );
          if (
            label.includes("(Div)") ||
            label === "Minutes" ||
            label === "Maps"
          )
            check(
              /^\d{1,8}(\.\d{1,5})?$/.test(value) &&
                (label !== "Maps" || Number.isInteger(+value)) &&
                (label.includes("(Div)") || +value > 0),
              "Check " + label,
            );
          if (label.endsWith("link"))
            check(
              /^https:\/\/[a-z0-9.-]+\//i.test(value),
              "Use an HTTPS character link.",
            );
        });
        const thread: Thread = {
          ...entry,
          title,
          category,
          details,
          league: get("league").slice(0, 60),
          replies: [],
          votes: [],
        };
        threads.unshift(thread);
        return thread.id;
      }
      check(
        target && !closed(target, time),
        "This thread is closed or unavailable.",
      );
      if (action === "reply") { check(target.replies.length < 200, "Thread reply limit reached."); target.replies.push(entry); }
      else if (action === "vote") {
        check(target.uid !== uid, "You cannot vote for yourself.");
        target.votes = target.votes.includes(uid)
          ? target.votes.filter((id) => id !== uid)
          : [...target.votes, uid];
      } else if (action === "solve") {
        check(
          target.uid === uid &&
            target.replies.some(
              (r) => r.id === get("answer") && r.uid !== uid,
            ),
          "Only the author can select another player's reply.",
        );
        target.solution = get("answer");
      } else throw new Invalid("Unknown action.");
      return target.id;
    });
    return Response.json({ id });
  } catch (e) {
    return Response.json(
      {
        error:
          e instanceof Invalid
            ? e.message
            : "Could not save your changes. Please retry.",
      },
      { status: e instanceof Invalid ? 400 : 503 },
    );
  }
}
