export const categories = {
  Market: "Market & Economy",
  "Build Clinic": "Build Clinic & Meta",
  Crafting: "Crafting Lab",
  Farming: "Farming & Atlas",
  Services: "Services & Party",
  General: "General & Feedback",
};
export type Category = keyof typeof categories;
export const names = Object.keys(categories) as Category[];
export const fields: Record<Category, string[]> = {
  Market: ["Item or currency", "Market outlook"],
  "Build Clinic": [
    "Ascendancy",
    "Budget (Div)",
    "Main issue",
    "Character or PoB link",
  ],
  Crafting: ["Item text (Ctrl+C)", "Target mod", "Remaining budget (Div)"],
  Farming: ["Maps", "Minutes", "Cost (Div)", "Revenue (Div)"],
  Services: ["Activity", "Region"],
  General: [],
};
export type Entry = {
  id: string;
  name: string;
  uid: string;
  body: string;
  time: number;
};
export type Thread = Entry & {
  title: string;
  category: Category;
  details: string[];
  votes: string[];
  replies: Entry[];
  solution?: string;
  league: string;
};
export function closed(t: Thread, now: number) {
  return t.category === "Services" && now >= t.time + 86400000;
}
export function activity(t: Thread) {
  return t.replies.at(-1)?.time ?? t.time;
}
export function date(time: number) {
  return new Date(time).toISOString().slice(0, 16).replace("T", " ") + " UTC";
}
export function starters(): Thread[] {
  function guide(
    id: string,
    category: Category,
    title: string,
    body: string,
  ): Thread {
    return {
      id,
      category,
      title,
      body,
      uid: "editorial",
      name: "PoE2Index",
      time: 0,
      league: "",
      details: [],
      votes: [],
      replies: [],
    };
  }
  return [
    guide(
      "price-spikes",
      "Market",
      "Price spike or thin market? How to read Market Movers",
      "Compare the 24H move with the 7D trend. Check the item variant and listing count before treating a price jump as a trend. A few expensive listings can move the displayed price without any sales.\n\nWhich item are you tracking, and what evidence would change your view?",
    ),
    guide(
      "farm-benchmark",
      "Farming",
      "How much are you really making per hour?",
      "Include time spent preparing maps, trading and clearing your stash. Subtract the cost of maps and supplies before dividing by hours played. Track unsold drops separately.\n\nFor example, 8 Div in sales minus 2 Div in costs over 90 minutes gives 4 Div per hour. Post your test in Farming using the farm log template.",
    ),
    guide(
      "craft-check",
      "Crafting",
      "Before you spend another Divine on a craft",
      "Paste the full item text, name the mod you want to keep and set a spending limit. Compare the cost of a replacement with the amount you are willing to risk.\n\nWhat would make you stop crafting and buy a finished item instead?",
    ),
    guide(
      "feedback",
      "General",
      "What should we improve on PoE2Index?",
      "Tell us which tool you were using and what you wanted to do. For a bug report, include the steps to reproduce it, your browser and the league. Please leave out personal account details.",
    ),
  ];
}
