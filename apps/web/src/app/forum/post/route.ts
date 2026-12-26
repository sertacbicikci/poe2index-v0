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

class Invalid extends Error {}
function check(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Invalid(message);
}
export async function POST(request: Request) {
  if (!allowsSameOriginMutation(request))
    return Response.json({ error: "Invalid origin." }, { status: 403 });
  const user = await getSessionUser(request);
  if (!user)
    return Response.json({ error: "Sign in to participate." }, { status: 401 });
  if (!allowAttempt("forum:" + user.id, 30))
    return Response.json(
      { error: "Please wait a few minutes." },
      { status: 429 },
    );
  try {
    const form = await request.formData();
    const get = (key: string) => String(form.get(key) ?? "").trim();
    const action = get("action");
    const category = get("category") as Category;
    const body = get("body"),
      title = get("title");
    const id = await updateDatabase((db) => {
      const threads = (db.threads ??= starters());
      const time = Date.now();
      const entry = {
        id: newUserId(),
        uid: user.id,
        name: user.displayName,
        body,
        time,
      };
      const target = threads.find((t) => t.id === get("id"));
      if (action === "thread" || action === "reply") {
        check(
          body.length >= 10 && body.length <= 5000,
          "Write 10–5,000 characters.",
        );
        const recent = threads
          .flatMap((t) => [t, ...t.replies])
          .filter((e) => e.uid === user.id && time - e.time < 300000);
        check(
          recent.length < 6 && !recent.some((e) => e.body === body),
          "Please wait before posting again.",
        );
        if (
          ["Market", "Services"].includes(
            action === "thread" ? category : (target?.category ?? ""),
          ) &&
          time - Date.parse(user.createdAt) < 86400000
        ) {
          check(
            !/https?:|www\.|[\w-]+\.[a-z]{2,}\b/i.test(
              [title, body, user.displayName, ...form.getAll("field")].join(
                " ",
              ),
            ),
            "Links in Market and Services unlock after 24 hours.",
          );
        }
      }
      if (action === "thread") {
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
      if (action === "reply") target.replies.push(entry);
      else if (action === "vote") {
        check(target.uid !== user.id, "You cannot vote for yourself.");
        target.votes = target.votes.includes(user.id)
          ? target.votes.filter((id) => id !== user.id)
          : [...target.votes, user.id];
      } else if (action === "solve") {
        check(
          target.uid === user.id &&
            target.replies.some(
              (r) => r.id === get("answer") && r.uid !== user.id,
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
