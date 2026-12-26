import { seo } from "@/lib/seo";
import Link from "next/link";
import {
  Activity,
  LifeBuoy,
  Award,
  ArrowBigUp,
  MessageSquare,
  Search,
  MessagesSquare,
} from "lucide-react";
import {
  activity,
  categories,
  closed,
  date,
  names,
  type Thread,
} from "@/lib/forum";
import { NewThread, Quote } from "./controls";
import { forumData } from "./data";
import "./forum.css";
export const metadata = seo("/forum", "PoE 2 Forum – Economy, Builds & Crafting", "Discuss Path of Exile 2 market trends, get build and crafting advice, compare farming results and find a party.");
export default async function Forum({
  searchParams,
}: {
  searchParams: Promise<{ category?: string; sort?: string; q?: string }>;
}) {
  const params = await searchParams;
  const cat = names.find((n) => n === params.category);
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const sort = typeof params.sort === "string" ? params.sort : "Trending";
  const { threads, user, ready, offline } = await forumData();
  const now = Date.now();
  const active = threads.filter((t) => !closed(t, now));
  const trend = (t: Thread) =>
    (1 + t.votes.length + 2 * t.replies.length) /
    (2 + (now - activity(t)) / 3600000) ** 1.3;
  const results = active
    .filter(
      (t) =>
        (!cat || t.category === cat) &&
        (sort !== "Unanswered" || (!t.replies.length && t.time > 0)) &&
        [t.title, t.name, t.body, ...t.details, ...t.replies.map((r) => r.body)]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
    )
    .sort((a, b) =>
      sort === "Top"
        ? b.votes.length - a.votes.length
        : sort === "Latest"
          ? b.time - a.time
          : trend(b) - trend(a),
    );
  const helpers = new Map<string, { name: string; count: number }>();
  for (const t of threads) {
    const answer = t.replies.find((r) => r.id === t.solution);
    if (answer && now - answer.time < 7 * 86400000)
      helpers.set(answer.uid, {
        name: answer.name,
        count: 1 + (helpers.get(answer.uid)?.count ?? 0),
      });
  }
  function links(rows: Thread[], empty: string) {
    return rows.length ? (
      rows.slice(0, 4).map((t) => (
        <Link key={t.id} href={"/forum/" + t.id}>
          {t.title}
        </Link>
      ))
    ) : (
      <p>{empty}</p>
    );
  }
  return (
    <div className="wrap forum">
      <div className="fBar">
        <h1>
          <MessagesSquare size={26} />
          Forum
        </h1>
        <NewThread initial={cat ?? "Market"} ready={ready} member={!!user} />
      </div>
      <nav aria-label="Forum categories">
        {["All", ...names].map((n) => (
          <Link
            key={n}
            className="fChip"
            aria-current={(cat ?? "All") === n ? "page" : undefined}
            href={{
              pathname: "/forum",
              query: { category: n === "All" ? undefined : n, sort, q },
            }}
          >
            {n}
          </Link>
        ))}
      </nav>
      {(!ready || offline) && (
        <p className="fNotice">
          {offline
            ? "Community storage is temporarily unavailable. Showing guides only."
            : "Read-only preview · You can browse guides and preview thread templates. Posting opens when membership is available."}
        </p>
      )}
      <div className="fGrid">
        <section className="panel">
          <div className="fTools">
            <form action="/forum">
              <input type="hidden" name="category" value={cat ?? ""} />
              <input type="hidden" name="sort" value={sort} />
              <input
                type="search"
                aria-label="Search threads"
                placeholder="Search threads…"
                name="q"
                defaultValue={q}
                maxLength={100}
              />
              <button aria-label="Search">
                <Search size={16} />
              </button>
            </form>
            <nav aria-label="Sort threads">
              {["Trending", "Latest", "Top", "Unanswered"].map((s) => (
                <Link
                  key={s}
                  href={{
                    pathname: "/forum",
                    query: { category: cat, q, sort: s },
                  }}
                  aria-current={s === sort ? "page" : undefined}
                >
                  {s}
                </Link>
              ))}
            </nav>
          </div>
          {results.slice(0, 100).map((t) => (
            <article key={t.id}>
              <div className="fMain">
                <div className="fMeta">
                  <b>{t.category}</b>
                  {t.solution && <strong>Solved</strong>}
                  {!t.time && <span>Editorial</span>}
                  {t.category === "Market" && t.details[0] && (
                    <Quote name={t.details[0]} league={t.league} />
                  )}
                </div>
                <Link href={"/forum/" + t.id}>{t.title}</Link>
                <small>
                  {t.name}
                  {!!activity(t) && " · " + date(activity(t))}
                </small>
              </div>
              <div className="fCount">
                <ArrowBigUp size={16} />
                {t.votes.length}
                <MessageSquare size={14} />
                {t.replies.length}
              </div>
            </article>
          ))}
          {!results.length && (
            <div className="fEmpty">
              <h2>
                {q
                  ? "No matching discussions"
                  : cat
                    ? categories[cat]
                    : "No open questions"}
              </h2>
              <p>
                {q
                  ? "Try a different search."
                  : cat === "Services"
                    ? "Listings close automatically after 24 hours."
                    : "There are no threads here yet."}
              </p>
              <Link href="/forum">View all discussions</Link>
            </div>
          )}
        </section>
        <aside>
          <section className="panel">
            <h2>
              <Activity />
              Active Market Threads
            </h2>
            {links(
              active
                .filter((t) => t.category === "Market")
                .sort((a, b) => trend(b) - trend(a)),
              "No active market discussions.",
            )}
          </section>
          <section className="panel">
            <h2>
              <LifeBuoy />
              Needs Help
            </h2>
            {links(
              active.filter(
                (t) =>
                  t.time &&
                  !t.replies.length &&
                  ["Build Clinic", "Crafting"].includes(t.category),
              ),
              "No unanswered build or crafting questions.",
            )}
          </section>
          <section className="panel">
            <h2>
              <Award />
              Weekly Top Helpers
            </h2>
            {helpers.size ? (
              Array.from(helpers)
                .sort((a, b) => b[1].count - a[1].count)
                .slice(0, 5)
                .map(([id, h]) => (
                  <p key={id}>
                    {h.name} · {h.count} solved
                  </p>
                ))
            ) : (
              <p>
                Helpers appear here when their replies are marked as solutions.
              </p>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}
