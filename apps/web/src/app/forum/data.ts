import { headers } from "next/headers";
import {
  getDatabase,
  getSessionUser,
} from "@/lib/community-store";
import { writable } from "@/lib/redis";
import { starters } from "@/lib/forum";

export async function forumData() {
  const h = await headers();
  try {
    const user = await getSessionUser(
      new Request("https://localhost", {
        headers: { cookie: h.get("cookie") ?? "" },
      }),
    );
    const db = await getDatabase();
    return {
      threads: db.threads ?? starters(),
      user: user?.id,
      ready: writable,
      offline: false,
    };
  } catch {
    return {
      threads: starters(),
      user: undefined,
      ready: false,
      offline: true,
    };
  }
}
