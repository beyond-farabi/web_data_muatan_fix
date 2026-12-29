"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";
import { formatRupiah } from "@/lib/format";
import { totalOf, type ShipmentDTO } from "@/lib/shipments";
import { ShipmentNote } from "./ShipmentNote";
import { ShipmentDialog } from "./ShipmentDialog";
import { DisplaySettings } from "./DisplaySettings";
import type { Preferences } from "@/lib/preferences";

type Filter = "all" | "pending" | "unpaid" | "done";

const filters: { key: Filter; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "pending", label: "Belum terkirim" },
  { key: "unpaid", label: "Belum lunas" },
  { key: "done", label: "Selesai" },
];

function matchesFilter(s: ShipmentDTO, filter: Filter) {
  if (filter === "pending") return !s.deliveredAt;
  if (filter === "unpaid") return !s.paidAt;
  if (filter === "done") return Boolean(s.deliveredAt && s.paidAt);
  return true;
}

function sortByDate(list: ShipmentDTO[]) {
  return [...list].sort((a, b) => b.shipmentDate.localeCompare(a.shipmentDate));
}

type Props = { userName: string; initialShipments: ShipmentDTO[]; preferences: Preferences };

export function Board({ userName, initialShipments, preferences }: Props) {
  const router = useRouter();

  // Satu sumber kebenaran untuk seluruh papan. Filter, pencarian, dan ringkasan
  // semuanya DITURUNKAN dari array ini, tidak disimpan terpisah.
  const [shipments, setShipments] = useState(initialShipments);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<ShipmentDTO | "new" | null>(null);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return shipments.filter((s) => {
      if (!matchesFilter(s, filter)) return false;
      if (!q) return true;
      return [s.title, s.itemName, s.driver, s.owner].some((v) => v.toLowerCase().includes(q));
    });
  }, [shipments, filter, query]);

  const summary = useMemo(() => {
    const unpaid = shipments.filter((s) => !s.paidAt);
    return {
      total: shipments.length,
      pending: shipments.filter((s) => !s.deliveredAt).length,
      unpaidCount: unpaid.length,
      unpaidAmount: unpaid.reduce((sum, s) => sum + totalOf(s), 0),
    };
  }, [shipments]);

  function upsert(updated: ShipmentDTO) {
    setShipments((prev) => {
      const exists = prev.some((s) => s.id === updated.id);
      const next = exists ? prev.map((s) => (s.id === updated.id ? updated : s)) : [updated, ...prev];
      return sortByDate(next);
    });
  }

  function remove(id: string) {
    setShipments((prev) => prev.filter((s) => s.id !== id));
  }

  async function logout() {
    await sendJson("/api/auth/logout", "POST");
    router.replace("/masuk");
    router.refresh();
  }

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line pb-4">
        <p className="font-display text-xl font-semibold">Papan Muatan</p>
        <div className="flex items-center gap-2 text-sm">
          <span className="mr-1 text-muted">{userName}</span>
          <DisplaySettings initial={preferences} />
          <button onClick={logout} className="rounded-md px-2 py-1 font-medium hover:bg-surface">
            Keluar
          </button>
        </div>
      </header>

      <section className="mt-8 flex flex-wrap items-end justify-between gap-6">
        <div className="max-w-xl">
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
            Pengiriman
          </h1>
          <p className="mt-2 text-muted">
            {summary.total === 0 ? (
              "Belum ada catatan."
            ) : (
              <>
                {summary.total} catatan, {summary.pending} belum terkirim.{" "}
                {summary.unpaidCount > 0 ? (
                  <>
                    Masih ada{" "}
                    <span className="tabular font-semibold text-ink">
                      {formatRupiah(summary.unpaidAmount)}
                    </span>{" "}
                    yang belum lunas.
                  </>
                ) : (
                  "Semua sudah lunas."
                )}
              </>
            )}
          </p>
        </div>
        <button
          onClick={() => setEditing("new")}
          className="rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-board shadow-sm"
        >
          Catatan baru
        </button>
      </section>

      {summary.total > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <div role="group" aria-label="Saring catatan" className="flex flex-wrap gap-1 rounded-lg border border-line bg-surface p-1">
            {filters.map((f) => {
              const count = shipments.filter((s) => matchesFilter(s, f.key)).length;
              const active = filter === f.key;
              return (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  aria-pressed={active}
                  className={`rounded-md px-3 py-1.5 text-sm transition-colors ${
                    active ? "bg-ink text-board" : "text-muted hover:text-ink"
                  }`}
                >
                  {f.label} <span className="tabular opacity-70">{count}</span>
                </button>
              );
            })}
          </div>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari judul, barang, sopir…"
            aria-label="Cari catatan"
            className="field max-w-xs flex-1"
          />
        </div>
      )}

      {summary.total === 0 ? (
        <EmptyState onCreate={() => setEditing("new")} />
      ) : visible.length === 0 ? (
        <p className="mt-16 text-center text-muted">Tidak ada catatan yang cocok dengan saringan ini.</p>
      ) : (
        <ul className="mt-10 grid grid-cols-[repeat(auto-fill,minmax(min(100%,18.5rem),1fr))] gap-x-6 gap-y-9">
          {visible.map((s) => (
            <li key={s.id}>
              <ShipmentNote
                shipment={s}
                onChange={upsert}
                onDelete={remove}
                onEdit={() => setEditing(s)}
              />
            </li>
          ))}
        </ul>
      )}

      {editing && (
        <ShipmentDialog
          shipment={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={(saved) => {
            upsert(saved);
            setEditing(null);
          }}
        />
      )}
    </div>
  );
}

function EmptyState({ onCreate }: { onCreate: () => void }) {
  return (
    <div className="mt-14 flex justify-center">
      <div className="note max-w-sm px-7 pb-7 pt-9 text-center" style={{ ["--tilt" as string]: "1.2deg" }}>
        <p className="font-display text-xl font-semibold">Papan masih kosong</p>
        <p className="mt-2 text-sm text-muted">
          Setiap pengiriman jadi satu catatan. Centang saat barang sampai, stempel saat sudah dibayar.
        </p>
        <button
          onClick={onCreate}
          className="mt-5 rounded-lg bg-ink px-4 py-2 text-sm font-medium text-board"
        >
          Tulis catatan pertama
        </button>
      </div>
    </div>
  );
}
