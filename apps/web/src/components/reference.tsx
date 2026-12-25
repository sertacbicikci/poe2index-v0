"use client";

import { useEffect, useId, useRef } from "react";
import type { ButtonHTMLAttributes, ReactNode } from "react";

type NavItem = { href: string; label: string; icon?: ReactNode; active?: boolean };

export function Navbar({ brand, items, actions }: {
  brand: ReactNode;
  items: NavItem[];
  actions?: ReactNode;
}) {
  return (
    <header>
      <div className="wrap head">
        <div className="brand">{brand}</div>
        <nav aria-label="Ana menü">
          {items.map(({ href, label, icon, active }) => (
            <a key={href} href={href} className={active ? "active" : undefined}
              aria-current={active ? "page" : undefined}>
              {icon}{label}
            </a>
          ))}
        </nav>
        <div className="tools">{actions}</div>
      </div>
    </header>
  );
}

export function Card({ title, icon, actions, children, className = "" }: {
  title: string;
  icon?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  const id = useId();
  return (
    <section className={`panel ${className}`} aria-labelledby={id}>
      <div className="row tableTitle">
        <h2 id={id}>{icon}{title}</h2>
        {actions}
      </div>
      {children}
    </section>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "icon";
};

export function Button({ variant = "secondary", className = "", type = "button", ...props }: ButtonProps) {
  const variants = { primary: "primary", secondary: "btn", icon: "square" };
  return <button type={type} className={`${variants[variant]} ${className}`} {...props} />;
}

export function SegmentedControl({ label, options, value, onChange }: {
  label: string;
  options: { value: string; label: string }[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <div role="group" aria-label={label} className="seg">
      {options.map(option => (
        <button key={option.value} type="button"
          className={value === option.value ? "on" : undefined}
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}>
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function ChangeBadge({ change, locale = "tr-TR", bare = false, lowerIsBetter = false }: {
  change: number;
  locale?: string;
  bare?: boolean;
  lowerIsBetter?: boolean;
}) {
  const direction = change > 0 ? "↗" : change < 0 ? "↘" : "";
  const beneficial = (change > 0) !== lowerIsBetter;
  const tone = change === 0 ? "" : beneficial ? "positive" : "negative";
  const magnitude = new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 })
    .format(Math.abs(change) / 100);
  return (
    <span className={`change ${tone}${bare ? " light" : ""}`}>
      <span aria-hidden="true">{direction}</span>
      <span>{change > 0 ? "+" : change < 0 ? "−" : ""}{magnitude}</span>
    </span>
  );
}

export function Modal({ title, children, onClose, closeLabel = "Kapat" }: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  closeLabel?: string;
}) {
  const modal = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = modal.current;
    if (!dialog) return;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog ref={modal} aria-labelledby={id}
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="sheet">
        <div className="row">
          <h2 id={id}>{title}</h2>
          <Button variant="icon" onClick={onClose} aria-label={closeLabel}>×</Button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
