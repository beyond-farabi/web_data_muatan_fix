"use client";

import { useEffect, useRef, useState } from "react";
import {
  htmlAttributes,
  TEXT_COOKIE,
  TEXT_SIZES,
  THEME_COOKIE,
  THEMES,
  type Preferences,
} from "@/lib/preferences";

const ONE_YEAR = 60 * 60 * 24 * 365;

function saveCookie(name: string, value: string) {
  document.cookie = `${name}=${value}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

// Terapkan langsung ke <html> supaya perubahan terlihat tanpa memuat ulang halaman.
function applyToDocument(prefs: Preferences) {
  const root = document.documentElement;
  for (const [attr, value] of Object.entries(htmlAttributes(prefs))) {
    if (value === undefined) root.removeAttribute(attr);
    else root.setAttribute(attr, value);
  }
}

export function DisplaySettings({ initial }: { initial: Preferences }) {
  const [prefs, setPrefs] = useState(initial);
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  // Tutup panel saat klik di luar atau menekan Esc
  useEffect(() => {
    if (!open) return;
    function onPointer(event: PointerEvent) {
      if (!wrapperRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function update(next: Partial<Preferences>) {
    const merged = { ...prefs, ...next };
    setPrefs(merged);
    applyToDocument(merged);
    saveCookie(TEXT_COOKIE, merged.text);
    saveCookie(THEME_COOKIE, merged.theme);
  }

  return (
    <div ref={wrapperRef} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="display-settings"
        className="rounded-md px-2 py-1 font-medium hover:bg-surface"
      >
        Tampilan
      </button>

      {open && (
        <div
          id="display-settings"
          className="absolute right-0 top-full z-20 mt-2 w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-line bg-surface p-4 shadow-xl"
        >
          <OptionGroup
            legend="Ukuran huruf"
            options={TEXT_SIZES}
            value={prefs.text}
            onChange={(text) => update({ text })}
          />
          <OptionGroup
            legend="Tema"
            options={THEMES}
            value={prefs.theme}
            onChange={(theme) => update({ theme })}
            className="mt-4"
          />
          <p className="mt-4 text-xs text-muted">Tersimpan di perangkat ini.</p>
        </div>
      )}
    </div>
  );
}

type OptionGroupProps<T extends string> = {
  legend: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
};

function OptionGroup<T extends string>({ legend, options, value, onChange, className = "" }: OptionGroupProps<T>) {
  return (
    <fieldset className={className}>
      <legend className="mb-2 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const active = option.value === value;
          return (
            <button
              key={option.value}
              type="button"
              onClick={() => onChange(option.value)}
              aria-pressed={active}
              className={`rounded-md border px-3 py-1.5 text-sm transition-colors ${
                active
                  ? "border-ink bg-ink text-board"
                  : "border-line text-muted hover:border-muted hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}
