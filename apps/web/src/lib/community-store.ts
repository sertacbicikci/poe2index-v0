import "server-only";
import {remote,writable,loadRemote,saveRemote} from "./redis";
import type { Thread } from "./forum";
import { createHmac, randomBytes, randomUUID, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";

const scrypt = promisify(scryptCallback) as (password: string, salt: string, keyLength: number) => Promise<Buffer>;
const databasePath = path.join(process.cwd(), ".data", "community.json");
const sessionCookie = "poe2_community_session";
const sessionLifetime = 60 * 60 * 24 * 30;

export interface CommunityUser {
  id: string;
  email: string | null;
  displayName: string;
  createdAt: string;
  passwordSalt?: string;
  passwordHash?: string;
  identities?: { provider: "google" | "reddit"; subject: string }[];
}
export interface CommunityPost {
  id: string;
  type: "question" | "answer";
  questionId: string | null;
  title: string | null;
  body: string;
  category: "Builds" | "Economy" | "Game help" | "Other";
  authorId: string;
  authorName: string;
  createdAt: string;
}
export type PriceAlertCondition = "DROPS_BELOW" | "RISES_ABOVE";
export interface MemberPriceAlert {
  id: string;
  userId: string;
  league: string;
  itemId: string;
  name: string;
  condition: PriceAlertCondition;
  targetPrice: number;
  active: boolean;
  lastMatched?: boolean;
  lastSnapshotAt?: string;
}
export interface MemberNotification {
  id: string;
  userId: string;
  alertId: string;
  title: string;
  body: string;
  createdAt: string;
  readAt?: string;
}
interface CommunityDatabase {
  threads?: Thread[];
  signals?: import("./spikes").Signal[];
  users: CommunityUser[];
  posts: CommunityPost[];
  priceAlerts: MemberPriceAlert[];
  notifications: MemberNotification[];
}

let mutationQueue: Promise<void> = Promise.resolve();
const attempts = new Map<string, number[]>();

async function readDatabase(): Promise<CommunityDatabase> {
  try {
    if (remote) return JSON.parse((await loadRemote()) ?? '{"users":[],"posts":[],"priceAlerts":[],"notifications":[]}');
    const contents = await readFile(databasePath, "utf8");
    const parsed = JSON.parse(contents) as Partial<CommunityDatabase>;
    return { signals: parsed.signals ?? [], ...(parsed.threads ? { threads: parsed.threads } : {}), users: parsed.users ?? [], posts: parsed.posts ?? [], priceAlerts: parsed.priceAlerts ?? [], notifications: parsed.notifications ?? [] };
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT") throw error;
    return { users: [], posts: [], priceAlerts: [], notifications: [] };
  }
}

export async function getDatabase(): Promise<CommunityDatabase> { return readDatabase(); }

export async function updateDatabase<T>(update: (database: CommunityDatabase) => T | Promise<T>): Promise<T> {
  let result!: T;
  const operation = mutationQueue.then(async () => {
    if (!writable) throw Error("Configure persistent storage before enabling community writes.");
    if (remote) {
      for (let i=0;i<5;i++) {
        const before = await loadRemote();
        const database: CommunityDatabase = before ? JSON.parse(before) : {users:[],posts:[],priceAlerts:[],notifications:[]};
        result = await update(database);
        if (await saveRemote(before, JSON.stringify(database))) return;
      }
      throw Error("Concurrent changes, retry.");
    }
    const database = await readDatabase();
    result = await update(database);
    await mkdir(path.dirname(databasePath), { recursive: true });
    const temporary = `${databasePath}.${process.pid}.tmp`;
    await writeFile(temporary, JSON.stringify(database), { encoding: "utf8", mode: 0o600 });
    await rename(temporary, databasePath);
  });
  mutationQueue = operation.then(() => undefined, () => undefined);
  await operation;
  return result;
}

export function publicUser(user: CommunityUser) { return { id: user.id, email: user.email, displayName: user.displayName, createdAt: user.createdAt }; }

export async function createPasswordHash(password: string) {
  const salt = randomBytes(16).toString("hex");
  const hash = await scrypt(password, salt, 64);
  return { passwordSalt: salt, passwordHash: hash.toString("hex") };
}

export async function verifyPassword(password: string, user: CommunityUser) {
  if (!user.passwordSalt || !user.passwordHash) return false;
  const expected = Buffer.from(user.passwordHash, "hex");
  const actual = await scrypt(password, user.passwordSalt, expected.length);
  return expected.length === actual.length && timingSafeEqual(expected, actual);
}

function authSecret() { return process.env.COMMUNITY_AUTH_SECRET ?? ""; }
export function hasSessionSecret() { return writable && authSecret().length >= 32; }

export function createSession(userId: string) {
  const secret = authSecret();
  if (secret.length < 32) throw new Error("Set COMMUNITY_AUTH_SECRET to a random value with at least 32 characters.");
  const payload = Buffer.from(JSON.stringify({ sub: userId, exp: Math.floor(Date.now() / 1000) + sessionLifetime })).toString("base64url");
  const signature = createHmac("sha256", secret).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export async function getSessionUser(request: Request): Promise<CommunityUser | null> {
  const token = request.headers.get("cookie")?.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${sessionCookie}=`))?.slice(sessionCookie.length + 1);
  if (!token || !hasSessionSecret()) return null;
  const [payload, signature, extra] = decodeURIComponent(token).split(".");
  if (!payload || !signature || extra) return null;
  const expected = createHmac("sha256", authSecret()).update(payload).digest();
  let received: Buffer;
  try { received = Buffer.from(signature, "base64url"); } catch { return null; }
  if (received.length !== expected.length || !timingSafeEqual(received, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { sub?: string; exp?: number };
    if (!data.sub || !data.exp || data.exp < Date.now() / 1000) return null;
    return (await readDatabase()).users.find((user) => user.id === data.sub) ?? null;
  } catch { return null; }
}

export function sessionCookieOptions() {
  return { httpOnly: true, secure: process.env.NODE_ENV === "production", sameSite: "lax" as const, path: "/", maxAge: sessionLifetime };
}
export function expiredSessionCookieOptions() { return { ...sessionCookieOptions(), maxAge: 0 }; }
export function sessionCookieName() { return sessionCookie; }
export function newUserId() { return randomUUID(); }
export function newOpaqueValue() { return randomBytes(32).toString("base64url"); }

export function allowsSameOriginMutation(request: Request) {
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

export function allowAttempt(key: string, limit = 8) {
  const now = Date.now();
  const recent = (attempts.get(key) ?? []).filter((time) => now - time < 5 * 60_000);
  if (recent.length >= limit) { attempts.set(key, recent); return false; }
  recent.push(now);
  attempts.set(key, recent);
  return true;
}

export async function upsertOAuthUser(provider: "google" | "reddit", subject: string, displayName: string, email: string | null, avatar?: string | null) {
  const identityName = displayName.trim().slice(0, 40) || (provider === "reddit" ? "Exile" : "Player");
  return updateDatabase((database) => {
    const existingByIdentity = database.users.find((user) => user.identities?.some((identity) => identity.provider === provider && identity.subject === subject));
    const existingByEmail = email ? database.users.find((user) => user.email?.toLowerCase() === email.toLowerCase()) : undefined;
    const existing = existingByIdentity ?? existingByEmail;
    if (existing) {
      existing.displayName = identityName;
      existing.email = email ?? existing.email;
      existing.identities = [...(existing.identities ?? []).filter((identity) => identity.provider !== provider || identity.subject !== subject), { provider, subject }];
      return existing;
    }
    const user: CommunityUser = { id: randomUUID(), email, displayName: identityName, createdAt: new Date().toISOString(), identities: [{ provider, subject }] };
    database.users.push(user);
    return user;
  });
}
