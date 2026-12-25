import type { NotificationAdapter, OcrProvider, StorageAdapter } from "@poe2/core";
import { noisyOcrSamples } from "@poe2/core";
export class LocalStorageAdapter implements StorageAdapter {
  async get<T>(key: string): Promise<T | null> { if (typeof window === "undefined") return null; try { const value = window.localStorage.getItem(key); return value ? JSON.parse(value) as T : null; } catch { return null; } }
  async set<T>(key: string, value: T): Promise<void> { if (typeof window !== "undefined") window.localStorage.setItem(key, JSON.stringify(value)); }
  async remove(key: string): Promise<void> { if (typeof window !== "undefined") window.localStorage.removeItem(key); }
}
export class MockOcrProvider implements OcrProvider {
  async readImage(file: Blob): Promise<string> { return file instanceof File && file.name.toLowerCase().includes("ring") ? noisyOcrSamples[1] : noisyOcrSamples[0]; }
}
export class BrowserNotificationAdapter implements NotificationAdapter {
  async notify(title: string, body: string): Promise<void> { if (typeof window !== "undefined" && "Notification" in window && Notification.permission === "granted") new Notification(title, { body }); }
}
