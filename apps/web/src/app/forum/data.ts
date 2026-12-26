import { headers } from "next/headers";
import {
  getDatabase,
  getSessionUser,
  hasSessionSecret,
} from "@/lib/community-store";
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
      ready: hasSessionSecret(),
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
