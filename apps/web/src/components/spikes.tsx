"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { choices, tags, type Snapshot } from "@/lib/spikes";
import { Modal } from "./reference";
import { ItemIcon, div, series, type Item } from "./prices";
const keyOf = (item: Item) => item.type + "-" + item.id;
export function useSpikes(league: string) {
  const [item, select] = useState<Item | null>(null);
  const [version, reload] = useState(0);
  const [result, set] = useState<{ url: string; data: Snapshot } | null>(null);
  const [failure, fail] = useState("");
  const key = item ? keyOf(item) : "";
  const url = "/api/spikes?" + new URLSearchParams({ league, key });
  useEffect(() => {
    select(null);
  }, [league]);
  useEffect(() => {
    if (!league) return;
    const ctrl = new AbortController();
    async function refresh() {
      try {
        const r = await fetch(url, { cache: "no-store", signal: ctrl.signal });
        if (!r.ok) throw Error();
        const data = await r.json();
        if (!ctrl.signal.aborted) {
          set({ url, data });
          fail("");
        }
      } catch {
        if (!ctrl.signal.aborted) fail(url);
      }
    }
    void refresh();
    const interval = setInterval(
      () => {
        if (!document.hidden) void refresh();
      },
      item ? 30000 : 120000,
    );
    return () => {
      ctrl.abort();
      clearInterval(interval);
    };
  }, [url, version]);
  const counts = result?.data.counts;
  const failed = failure === url;
  return {
    button: (row: Item) => (
      <button
        type="button"
        className="spikeButton"
        aria-label={"Why the Spike? " + row.name}
        title="Why the Spike?"
        onClick={() => select(row)}
      >
        <MessageCircle size={15} />
        {failed || !counts ? "–" : (counts[keyOf(row)] ?? 0)}
      </button>
    ),
    panel: item ? (
      <SpikePanel
        key={key}
        item={item}
        league={league}
        data={result?.url === url && !failed ? result.data : null}
        failed={failed}
        refresh={() => reload((n) => n + 1)}
        close={() => select(null)}
      />
    ) : null,
  };
}
function SpikePanel({
  item,
  league,
  data,
  failed,
  refresh,
  close,
}: {
  item: Item;
  league: string;
  data: Snapshot | null;
  failed: boolean;
  refresh: () => void;
  close: () => void;
}) {
  const [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [draft, edit] = useState("");
  const [tag, choose] = useState(tags[0]!);
  const previous = series(item).at(-2);
  const change =
    previous && previous > 0 ? (item.price / previous - 1) * 100 : null;
  async function send(kind: string, label: string) {
    setBusy(true);
    setMessage("");
    try {
      const r = await fetch("/api/spikes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind,
          label,
          league,
          key: keyOf(item),
          text: draft,
        }),
      });
      if (!r.ok) {
        setMessage((await r.json()).error);
        return;
      }
      if (kind === "note") {
        edit("");
        setMessage("Note saved.");
      }
      refresh();
    } catch {
      setMessage("Could not save. Please retry.");
    } finally {
      setBusy(false);
    }
  }
  const total = data?.votes.reduce((a, b) => a + b, 0) ?? 0;
  return (
    <Modal title="Why the Spike?" closeLabel="Close" onClose={close}>
      <div className="spikePanel">
        <div className="row">
          <ItemIcon item={item} />
          <b>{item.name}</b>
          <b className="gold">{div(item.price)}</b>
        </div>
        <p>
          {item.base} · {league}
        </p>
        <p>
          {change !== null && (
            <>
              24H{" "}
              <strong className={change >= 0 ? "positive" : "negative"}>
                {change > 0 ? "+" : ""}
                {change.toFixed(2)}%
              </strong>{" "}
              ·{" "}
            </>
          )}
          {item.count} listings
        </p>
        <p>
          {item.count < 10
            ? "Fewer than 10 listings. A single listing can sway the estimate. "
            : ""}
          Listing prices do not confirm sales. Votes reflect player opinions.
        </p>
        {failed ? (
          <button onClick={refresh}>Community unavailable · Retry</button>
        ) : !data ? (
          <p>Loading notes…</p>
        ) : (
          <>
            <h3>Community vote · 24H</h3>
            <div className="spikeVotes">
              {choices.map((v, i) => (
                <button
                  key={v}
                  disabled={!data.member || busy}
                  aria-pressed={data.mine === v}
                  onClick={() => send("vote", v)}
                >
                  {v}
                  <br />
                  <b>
                    {data.votes[i]}{" "}
                    {total > 0 &&
                      " · " + Math.round((100 * data.votes[i]!) / total) + "%"}
                  </b>
                </button>
              ))}
            </div>
            {total === 0 && <p>No votes yet.</p>}
            {data.member ? (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  void send("note", tag);
                }}
              >
                <select
                  aria-label="Note tag"
                  value={tag}
                  onChange={(e) => choose(e.target.value)}
                >
                  {tags.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
                <input
                  required
                  minLength={5}
                  maxLength={140}
                  aria-label="Market note"
                  placeholder="What changed? No links or player names."
                  value={draft}
                  onChange={(e) => edit(e.target.value)}
                />
                <button disabled={busy} className="gold">
                  Save note
                </button>{" "}
                · One note per item. A new note replaces yours.
              </form>
            ) : data.ready ? (
              <Link
                className="gold"
                href="/community#member-access"
                onClick={close}
              >
                Sign in to vote or add a note
              </Link>
            ) : (
              <p>
                Read-only · Voting and notes open when sign-in is available.
              </p>
            )}
            <p role="status">{message}</p>
            <h3>Market notes · 24H ({data.notes.length})</h3>
            {!data.notes.length && <p>No notes in the past 24 hours.</p>}
            {data.notes.map((n, i) => (
              <p key={i}>
                <b className="gold">[{n.label}]</b> {n.text} ·{" "}
                {new Date(n.at).toISOString().slice(11, 16)} UTC
              </p>
            ))}
          </>
        )}
      </div>
    </Modal>
  );
}
