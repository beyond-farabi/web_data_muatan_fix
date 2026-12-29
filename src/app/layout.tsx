import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "@fontsource-variable/bricolage-grotesque";
import "@fontsource-variable/public-sans";
import { htmlAttributes, parsePreferences, TEXT_COOKIE, THEME_COOKIE } from "@/lib/preferences";
import "./globals.css";

export const metadata: Metadata = {
  title: "Papan Muatan",
  description: "Catatan pengiriman barang: siapa yang mengantar, siapa pemiliknya, dan apakah sudah lunas.",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#e8e9e5" },
    { media: "(prefers-color-scheme: dark)", color: "#151a20" },
  ],
};

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const store = await cookies();
  const prefs = parsePreferences(store.get(TEXT_COOKIE)?.value, store.get(THEME_COOKIE)?.value);

  return (
    <html lang="id" className="h-full" {...htmlAttributes(prefs)}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
