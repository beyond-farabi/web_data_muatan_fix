"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";
import type { Preferences } from "@/lib/preferences";
import { DisplaySettings } from "./DisplaySettings";

const links = [
  { href: "/", label: "Papan" },
  { href: "/rekap", label: "Rekap" },
  { href: "/pengaturan", label: "Pengaturan" },
] as const;

export function AppHeader({ userName, preferences }: { userName: string; preferences: Preferences }) {
  const router = useRouter();
  const pathname = usePathname();

  async function logout() {
    await sendJson("/api/auth/logout", "POST");
    router.replace("/masuk");
    router.refresh();
  }

  return (
    <header className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 border-b-1.3 border-line pb-4">
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
        <Link href="/" className="font-display text-xl font-semibold">
          Papan Muatan
        </Link>
        <nav aria-label="Menu utama" className="flex gap-1 text-sm">
          {links.map((link) => {
            const active = pathname === link.href;
            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-md px-2 py-1 ${active ? "font-semibold text-ink" : "text-muted hover:text-ink"}`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </div>
      <div className="flex items-center gap-2 text-sm">
        <span className="mr-1 text-muted">{userName}</span>
        <DisplaySettings initial={preferences} />
        <button onClick={logout} className="rounded-md px-2 py-1 font-medium hover:bg-surface">
          Keluar
        </button>
      </div>
    </header>
  );
}
