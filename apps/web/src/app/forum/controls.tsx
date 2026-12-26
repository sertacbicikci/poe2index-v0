"use client";
import { useRef, useState, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Plus, X, ArrowBigUp, CheckCheck } from "lucide-react";
import { categories, names, fields, type Category } from "@/lib/forum";
import { usePrices, div } from "@/components/prices";

function Submit({
  action,
  id,
  children,
}: {
  action: string;
  id?: string;
  children: ReactNode;
}) {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  const router = useRouter();
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const data = new FormData(form);
        data.set("action", action);
        if (id) data.set("id", id);
        setBusy(true);
        setError("");
        try {
          const response = await fetch("/forum/post", {
            method: "POST",
            body: data,
          });
          const result = await response.json();
          if (!response.ok) {
            setError(result.error);
            return;
          }
          if (action === "thread") {
            form.closest("dialog")?.close();
            router.push("/forum/" + result.id);
          } else {
            form.reset();
            router.refresh();
          }
        } catch {
          setError("Connection failed. Please retry.");
        } finally {
          setBusy(false);
        }
      }}
    >
      <fieldset disabled={busy}>{children}</fieldset>
      {error && <p role="alert">{error}</p>}
    </form>
  );
}
export function NewThread({
  initial,
  ready,
  member,
}: {
  initial: Category;
  ready: boolean;
  member: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [cat, set] = useState(initial);
  const { feed } = usePrices();
  return (
    <>
      <button
        className="fGold"
        onClick={() => {
          set(initial);
          dialog.current?.showModal();
        }}
      >
        <Plus size={16} />
        New Thread
      </button>
      <dialog ref={dialog} aria-label="New thread">
        <div className="fBar">
          <h2>New Thread</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X size={18} />
          </button>
        </div>
        {(
          <>
            {!ready && (
              <p className="fNotice">
                Read-only preview · Posting opens when storage is available.
              </p>
            )}
            <Submit action="thread">
              {!member && <Nickname />}
              <label>
                Category
                <select
                  name="category"
                  value={cat}
                  onChange={(e) => set(e.target.value as Category)}
                >
                  {names.map((n) => (
                    <option value={n} key={n}>
                      {categories[n]}
                    </option>
                  ))}
                </select>
              </label>
              <input type="hidden" name="league" value={feed?.league ?? ""} />
              <label>
                Title
                <input
                  required
                  name="title"
                  minLength={8}
                  maxLength={120}
                  placeholder="What would you like to discuss?"
                />
              </label>
              {fields[cat].map((label) => (
                <label key={label}>
                  {label}
                  {label.startsWith("Item text") ? (
                    <textarea name="field" rows={5} maxLength={4000} required />
                  ) : (
                    <input
                      name="field"
                      required
                      maxLength={180}
                      list={
                        label.startsWith("Item") ? "unique-list" : undefined
                      }
                      type={
                        label.includes("(Div)") ||
                        ["Maps", "Minutes"].includes(label)
                          ? "number"
                          : label.endsWith("link")
                            ? "url"
                            : "text"
                      }
                      min={["Maps", "Minutes"].includes(label) ? 1 : 0}
                      step={label === "Maps" ? 1 : "any"}
                    />
                  )}
                </label>
              ))}
              {cat === "Market" && (
                <datalist id="unique-list">
                  {Array.from(new Set(feed?.items.map((i) => i.name))).map(
                    (n) => (
                      <option key={n} value={n} />
                    ),
                  )}
                </datalist>
              )}
              <label>
                Details
                <textarea
                  required
                  minLength={10}
                  maxLength={5000}
                  name="body"
                  rows={4}
                  placeholder="Include context and what you’ve tried."
                />
              </label>
              {cat === "Services" && <p>Listings close after 24 hours.</p>}
              <button className="fGold" disabled={!ready}>
                Publish thread
              </button>
            </Submit>
          </>
        )}
      </dialog>
    </>
  );
}
function Nickname() { return <label>Nickname<input name="nickname" required minLength={2} maxLength={24} placeholder="Your nickname" /><small>Post as a guest. No account required.</small></label>; }
export function Reply({ id, member }: { id: string; member: boolean }) {
  return (
    <Submit action="reply" id={id}>
      {!member && <Nickname />}
      <label>
        Join the discussion
        <textarea
          name="body"
          rows={4}
          required
          minLength={10}
          maxLength={5000}
          placeholder="Write a helpful reply…"
        />
      </label>
      <button className="fGold">Post reply</button>
    </Submit>
  );
}
export function Vote({ id, voted }: { id: string; voted: boolean }) {
  return (
    <Submit action="vote" id={id}>
      <button className="fChip" aria-pressed={voted}>
        <ArrowBigUp size={15} />
        {voted ? "Upvoted" : "Upvote"}
      </button>
    </Submit>
  );
}
export function Solve({ id, answer }: { id: string; answer: string }) {
  return (
    <Submit action="solve" id={id}>
      <input type="hidden" name="answer" value={answer} />
      <button className="fChip">
        <CheckCheck size={14} />
        Mark as Solution
      </button>
    </Submit>
  );
}
export function Quote({ name, league }: { name: string; league: string }) {
  const { feed, open } = usePrices();
  const item = feed?.items.find(
    (i) => i.name.toLowerCase() === name.toLowerCase(),
  );
  return item && league === feed?.league ? (
    <button className="fChip" onClick={() => open(item)}>
      <img width={20} height={20} alt="" src={item.icon} />
      {name} · {div(item.price)}
    </button>
  ) : (
    <span>{name}</span>
  );
}
