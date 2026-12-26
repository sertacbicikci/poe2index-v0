import { seo } from "@/lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { categories, closed, date, fields } from "@/lib/forum";
import { forumData } from "../data";
import { Quote, Reply, Solve, Vote } from "../controls";
import "../forum.css";
type Props = { params: Promise<{ id: string }> };
const load = cache(async (id: string) => {
  const { threads, user, ready, offline } = await forumData();
  const t = threads.find((t) => t.id === id);
  if (!t && offline) throw Error("Forum temporarily unavailable");
  if (!t) notFound();
  return { t, user, ready };
});
export async function generateMetadata({ params }: Props) {
  const { t } = await load((await params).id);
  return seo("/forum/" + t.id, t.title, t.body.replace(/\s+/g, " ").slice(0, 155), !closed(t, Date.now()));
}
export default async function Topic({ params }: Props) {
  const { t, user, ready } = await load((await params).id);
  const locked = closed(t, Date.now());
  const replies = [...t.replies].sort(
    (a, b) => Number(b.id === t.solution) - Number(a.id === t.solution),
  );
  const d = t.details;
  return (
    <div className="wrap forum fTopic">
      <Link href={"/forum?category=" + encodeURIComponent(t.category)}>
        ← Forum / {categories[t.category]}
      </Link>
      <section className="panel">
        <div className="fMeta">
          <b>{t.category}</b>
          {t.solution && <strong>Solved</strong>}
          {t.league}
          {t.category === "Services" &&
            (locked ? "Closed" : "Closes " + date(t.time + 86400000))}
        </div>
        <h1>{t.title}</h1>
        <small>
          {t.name} · {t.time ? date(t.time) : "Editorial"}
        </small>
        {!!d.length && (
          <dl>
            {d.map((v, i) => (
              <div key={i}>
                <dt>{fields[t.category][i]}</dt>
                <dd>
                  {t.category === "Market" && !i ? (
                    <Quote name={v} league={t.league} />
                  ) : t.category === "Build Clinic" && i === 3 ? (
                    <a href={v} rel="nofollow ugc noreferrer">
                      {v}
                    </a>
                  ) : (
                    v
                  )}
                </dd>
              </div>
            ))}
            {t.category === "Farming" && (
              <div>
                <dt>Net Div/hour</dt>
                <dd>
                  <strong>
                    {(
                      ((Number(d[3]) - Number(d[2])) * 60) /
                      Number(d[1])
                    ).toFixed(2)}
                  </strong>
                </dd>
              </div>
            )}
          </dl>
        )}
        <p>{t.body}</p>
        <div className="fMeta">
          {t.votes.length} votes · {replies.length} replies{" "}
          {user && !locked && user !== t.uid && (
            <Vote id={t.id} voted={t.votes.includes(user)} />
          )}
        </div>
      </section>
      {replies.map((r) => (
        <section className="panel" key={r.id}>
          {r.id === t.solution && <strong>✓ Accepted solution</strong>}
          <small>
            {r.name} · {date(r.time)}
          </small>
          <p>{r.body}</p>
          {user === t.uid &&
            r.uid !== user &&
            !locked &&
            r.id !== t.solution && <Solve id={t.id} answer={r.id} />}
        </section>
      ))}
      {locked ? (
        <p>This listing is closed.</p>
      ) : !ready ? (
        <p>Read-only preview · Replies are currently unavailable.</p>
      ) : user ? (
        <section className="panel">
          <Reply id={t.id} />
        </section>
      ) : (
        <Link className="fGold" href="/community#member-access">
          Sign in to reply or vote
        </Link>
      )}
    </div>
  );
}
