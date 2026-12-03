"use client";

import { Globe } from "lucide-react";

import { getLang, LANGS, setLang, type Lang } from "@/lib/i18n";

/** Pilihan bahasa UI (Indonesia default, Inggris, Mandarin). Pilihan tersimpan di localStorage. */
export function LanguageSwitcher() {
  const lang = getLang();
  return (
    <label className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-2 py-1 text-xs text-muted-foreground">
      <Globe className="size-3.5" aria-hidden="true" />
      <span className="sr-only">Bahasa / Language</span>
      <select
        aria-label="Bahasa / Language"
        value={lang}
        onChange={(e) => setLang(e.target.value as Lang)}
        className="cursor-pointer bg-transparent text-foreground outline-none"
      >
        {LANGS.map((l) => (
          <option key={l.code} value={l.code}>
            {l.label}
          </option>
        ))}
      </select>
    </label>
  );
}
