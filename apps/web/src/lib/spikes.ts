export const tags = [
  "Streamer Effect",
  "Meta Shift",
  "Price Fixing / Bait",
  "Low Supply",
];
export const choices = ["Real Demand", "Manipulation"];
export type Signal = {
  league: string;
  key: string;
  user: string;
  at: number;
  kind: "vote" | "note";
  label: string;
  text: string;
};
export type Snapshot = {
  ready: boolean;
  member: boolean;
  counts: Record<string, number>;
  notes: Pick<Signal, "label" | "text" | "at">[];
  votes: number[];
  mine: string;
};
