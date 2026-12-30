"use client";

import { useState } from "react";
import { shareOrDownload } from "@/lib/share";
import type { ShipmentDTO } from "@/lib/shipments";
import { usePopover } from "./usePopover";

const DOCS = [
  { kind: "nota", label: "Nota tagihan", hint: "untuk pemilik barang" },
  { kind: "kwitansi", label: "Kwitansi", hint: "bukti uang diterima" },
  { kind: "surat-jalan", label: "Surat jalan", hint: "untuk sopir, tanpa harga" },
] as const;

export function DocumentMenu({ shipment }: { shipment: ShipmentDTO }) {
  const { open, setOpen, ref } = usePopover();
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  async function handle(kind: (typeof DOCS)[number]["kind"], label: string) {
    setBusy(kind);
    setMessage("");
    try {
      const result = await shareOrDownload(
        `/api/shipments/${shipment.id}/documents/${kind}`,
        `${kind}.pdf`,
        `${label} - ${shipment.title}`,
      );
      if (result !== "cancelled") setOpen(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Gagal membuat dokumen");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div ref={ref} className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-expanded={open} className="hover:text-ink hover:underline">
        Dokumen
      </button>
      {open && (
        <div className="absolute bottom-full left-0 z-20 mb-2 w-60 rounded-xl border border-line bg-surface p-1.5 text-sm text-ink shadow-xl">
          {DOCS.map((doc) => {
            const unavailable = doc.kind === "kwitansi" && shipment.payments.length === 0;
            return (
              <button
                key={doc.kind}
                onClick={() => handle(doc.kind, doc.label)}
                disabled={unavailable || busy !== null}
                className="block w-full rounded-lg px-3 py-2 text-left hover:bg-board disabled:opacity-45 disabled:hover:bg-transparent"
              >
                <span className="block font-medium">{busy === doc.kind ? "Menyiapkan..." : doc.label}</span>
                <span className="block text-xs text-muted">
                  {unavailable ? "belum ada pembayaran" : doc.hint}
                </span>
              </button>
            );
          })}
          {message && (
            <p role="alert" className="px-3 py-1.5 text-xs text-danger">
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
