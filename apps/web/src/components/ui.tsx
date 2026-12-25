"use client";
import { X } from "lucide-react";
import { useEffect } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";
export function Card({ children, className = "" }: { children: ReactNode; className?: string }) { return <section className={"card " + className}>{children}</section>; }
export function Badge({ children, tone = "muted" }: { children: ReactNode; tone?: "muted" | "green" | "amber" | "rose" }) {
  const tones = { muted: "bg-white/[.06] text-zinc-300", green: "bg-emerald-400/10 text-emerald-300", amber: "bg-amber-300/10 text-amber-200", rose: "bg-rose-400/10 text-rose-300" };
  return <span className={"inline-flex items-center rounded-full px-2.5 py-1 text-[11px] font-medium " + tones[tone]}>{children}</span>;
}
export function Button({ children, kind = "default", className = "", ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { kind?: "default" | "primary" | "quiet" }) {
  const styles = { default: "hub-button", primary: "hub-button primary", quiet: "text-zinc-400 hover:bg-white/[.06] hover:text-white" };
  return <button {...props} className={"inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-sm transition-colors duration-150 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-300 " + styles[kind] + " " + className}>{children}</button>;
}
export function ProgressBar({ value, tone = "bg-zinc-200" }: { value: number; tone?: string }) { return <div className="h-1.5 overflow-hidden rounded-full bg-white/[.08]"><div className={"h-full rounded-full " + tone} style={{ width: Math.max(0, Math.min(100, value)) + "%" }} /></div>; }
export function Tabs<T extends string>({ items, value, onChange }: { items: { value: T; label: string }[]; value: T; onChange: (value: T) => void }) {
  return <div className="mb-5 flex gap-1 border-b border-white/[.08] pb-3">{items.map((item) => <Button key={item.value} kind={value === item.value ? "default" : "quiet"} onClick={() => onChange(item.value)}>{item.label}</Button>)}</div>;
}
export function Drawer({ open, title, onClose, children }: { open: boolean; title: string; onClose: () => void; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const closeOnEscape = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [open, onClose]);
  if (!open) return null;
  return <div className="fixed inset-0 z-50 bg-black/60" onMouseDown={onClose}><aside className="absolute bottom-0 right-0 top-0 w-full max-w-lg overflow-y-auto border-l border-white/[.08] bg-[#101013] p-6 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}><div className="mb-7 flex items-center justify-between"><h2 className="text-lg font-medium">{title}</h2><Button kind="quiet" onClick={onClose} aria-label="Close drawer"><X size={18}/></Button></div>{children}</aside></div>;
}
