// Pengaturan tampilan per perangkat: ukuran huruf dan tema.
// Disimpan di cookie (bukan localStorage) supaya SERVER sudah tahu pilihannya
// saat merender HTML. Hasilnya, halaman langsung tampil dengan ukuran yang benar,
// tanpa sempat berkedip dari ukuran kecil ke besar.

export const TEXT_SIZES = [
  { value: "sm", label: "Kecil" },
  { value: "md", label: "Sedang" },
  { value: "lg", label: "Besar" },
  { value: "xl", label: "Super besar" },
] as const;

export const THEMES = [
  { value: "system", label: "Otomatis" },
  { value: "light", label: "Terang" },
  { value: "dark", label: "Gelap" },
] as const;

export type TextSize = (typeof TEXT_SIZES)[number]["value"];
export type Theme = (typeof THEMES)[number]["value"];
export type Preferences = { text: TextSize; theme: Theme };

export const TEXT_COOKIE = "pref_text";
export const THEME_COOKIE = "pref_theme";

// Isi cookie datang dari browser, jadi tetap diperiksa: nilai asing jatuh ke bawaan.
export function parsePreferences(text?: string, theme?: string): Preferences {
  return {
    text: TEXT_SIZES.some((t) => t.value === text) ? (text as TextSize) : "md",
    theme: THEMES.some((t) => t.value === theme) ? (theme as Theme) : "system",
  };
}

// Atribut untuk <html>. Tema "system" sengaja tanpa atribut, supaya CSS
// mengikuti pengaturan perangkat lewat @media (prefers-color-scheme).
export function htmlAttributes(prefs: Preferences) {
  return {
    "data-text": prefs.text,
    "data-theme": prefs.theme === "system" ? undefined : prefs.theme,
  };
}
