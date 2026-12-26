"use client";
import { useState } from "react";
export function RateInput({
  from,
  to,
  rate,
}: {
  from: string;
  to: string;
  rate: number;
}) {
  const [amount, set] = useState("1");
  const [flip, toggle] = useState(false);
  const n = Number(amount) * (flip ? 1 / rate : rate);
  return (
    <div
      style={{
        display: "flex",
        gap: 14,
        alignItems: "center",
        flexWrap: "wrap",
        marginBlock: 20,
      }}
    >
      <label>
        {flip ? to : from}{" "}
        <input
          style={{
            width: 100,
            padding: 9,
            background: "var(--bg)",
            borderRadius: 7,
          }}
          type="number"
          min="0"
          step="any"
          value={amount}
          onChange={(e) => set(e.target.value)}
        />
      </label>
      <button className="gold" onClick={() => toggle(!flip)}>
        ⇄ Swap
      </button>
      <output>
        {amount && Number.isFinite(n) && n >= 0
          ? n.toLocaleString("en-US", { maximumSignificantDigits: 6 })
          : "—"}{" "}
        {flip ? from : to}
      </output>
    </div>
  );
}
