// i18n Noirskala — kamus terjemahan string UI.
// Bahasa default: Indonesia (id). Pilihan tersimpan di localStorage ("noirskala-lang").
// Kunci kamus = teks Mandarin asli; bila terjemahan tidak ada, tampilkan kunci apa adanya.
import { DICT } from "./i18n-dict";

export type Lang = "id" | "en" | "zh";

const STORAGE_KEY = "noirskala-lang";

export const LANGS: { code: Lang; label: string }[] = [
  { code: "id", label: "Bahasa Indonesia" },
  { code: "en", label: "English" },
  { code: "zh", label: "中文" },
];

export function getLang(): Lang {
  if (typeof window === "undefined") return "id";
  const v = window.localStorage.getItem(STORAGE_KEY);
  return v === "en" || v === "zh" ? v : "id";
}

export function setLang(lang: Lang): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, lang);
  window.location.reload();
}

export function t(key: string): string {
  const lang = getLang();
  if (lang === "zh") return key;
  // Kunci di kode kadang membawa spasi/newline di ujung (segmen template);
  // kamus menyimpan versi trim — coba kunci persis dulu, lalu versi trim.
  const entry = DICT[key] ?? DICT[key.trim()];
  if (!entry) return key;
  return lang === "en" ? entry.en : entry.id;
}
