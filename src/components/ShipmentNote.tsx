"use client";

import { useState } from "react";
import { sendJson } from "@/lib/api-client";
import { formatEventDate, formatPlainDate, formatRupiah, formatShipmentDate } from "@/lib/format";
import {
  daysLate,
  isOverdue,
  paidOf,
  paymentStatus,
  remainingOf,
  totalOf,
  type ShipmentDTO,
} from "@/lib/shipments";
import { DocumentMenu } from "./DocumentMenu";

// Kemiringan kecil yang selalu sama untuk catatan yang sama (diturunkan dari id),
// supaya papan terasa ditempel tangan tapi tidak "menari" setiap render ulang.
function tiltFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ((Math.abs(hash) % 25) - 12) / 10; // -1.2deg .. 1.2deg
}

type Props = {
  shipment: ShipmentDTO;
  today: string;
  onChange: (updated: ShipmentDTO) => void;
  onDelete: (id: string) => void;
  onEdit: () => void;
  onPay: () => void;
  onRemind: () => void;
};

export function ShipmentNote({ shipment: s, today, onChange, onDelete, onEdit, onPay, onRemind }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const delivered = Boolean(s.deliveredAt);
  const status = paymentStatus(s);
  const overdue = isOverdue(s, today);
  const total = totalOf(s);
  const paid = paidOf(s);

  async function toggleDelivered(value: boolean) {
    setPending(true);
    setError("");
    const result = await sendJson<ShipmentDTO>(`/api/shipments/${s.id}`, "PATCH", { delivered: value });
    setPending(false);
    if (result.ok) onChange(result.data);
    else setError(result.message);
  }

  async function handleDelete() {
    if (!confirm(`Hapus catatan "${s.title}" beserta riwayat pembayarannya? Tindakan ini tidak bisa dibatalkan.`)) return;
    setPending(true);
    const result = await sendJson(`/api/shipments/${s.id}`, "DELETE");
    if (result.ok) onDelete(s.id);
    else {
      setPending(false);
      setError(result.message);
    }
  }

  return (
    <article
      className="note px-5 pb-4 pt-6"
      data-delivered={delivered}
      data-overdue={overdue}
      aria-busy={pending}
      style={{ ["--tilt" as string]: `${tiltFor(s.id)}deg` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="strikeable font-display text-lg font-semibold leading-snug break-words">{s.title}</h2>
          <p className="mt-0.5 text-sm text-muted">{formatShipmentDate(s.shipmentDate)}</p>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md py-1 text-xs text-muted">
          <input
            type="checkbox"
            checked={delivered}
            disabled={pending}
            onChange={(e) => toggleDelivered(e.target.checked)}
            className="size-5 cursor-pointer accent-[var(--ink)]"
          />
          Terkirim
        </label>
      </div>

      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1.5 text-sm">
        <dt className="text-muted">Barang</dt>
        <dd className="strikeable break-words">{s.itemName}</dd>
        <dt className="text-muted">Jumlah</dt>
        <dd className="strikeable tabular">
          {s.quantity.toLocaleString("id-ID")} × {formatRupiah(s.pricePerUnit)}
        </dd>
        <dt className="text-muted">Sopir</dt>
        <dd className="strikeable break-words">{s.driver}</dd>
        <dt className="text-muted">Pemilik</dt>
        <dd className="strikeable break-words">{s.owner}</dd>
      </dl>

      <div className="mt-4 border-t border-dashed border-current/15 pt-3">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="text-xs text-muted">Total</p>
            <p className="strikeable tabular whitespace-nowrap text-lg font-semibold">{formatRupiah(total)}</p>
          </div>
          {status === "paid" ? (
            <button onClick={onPay} title="Lihat riwayat pembayaran" className="stamp">
              LUNAS
            </button>
          ) : (
            <button
              onClick={onPay}
              disabled={pending}
              className="whitespace-nowrap rounded-md border border-current/25 px-3 py-1.5 text-sm font-medium hover:bg-black/5 disabled:opacity-50"
            >
              Catat bayar
            </button>
          )}
        </div>

        {status === "partial" && (
          <div className="mt-3">
            <div
              className="h-1.5 overflow-hidden rounded-full bg-current/10"
              role="progressbar"
              aria-label="Sudah dibayar"
              aria-valuemin={0}
              aria-valuemax={total}
              aria-valuenow={paid}
            >
              <div className="h-full rounded-full bg-stamp" style={{ width: `${(paid / total) * 100}%` }} />
            </div>
            <p className="mt-1.5 text-xs text-muted tabular">
              Dibayar <span className="whitespace-nowrap">{formatRupiah(paid)}</span>, sisa{" "}
              <span className="whitespace-nowrap font-semibold text-ink">{formatRupiah(remainingOf(s))}</span>
            </p>
          </div>
        )}

        {s.dueDate && status !== "paid" && (
          <p className={`mt-2 text-xs ${overdue ? "font-semibold text-danger" : "text-muted"}`}>
            {overdue
              ? `Lewat ${daysLate(s.dueDate, today)} hari dari jatuh tempo ${formatPlainDate(s.dueDate)}`
              : `Jatuh tempo ${formatPlainDate(s.dueDate)}`}
          </p>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <button onClick={onEdit} disabled={pending} className="hover:text-ink hover:underline">
          Ubah
        </button>
        <DocumentMenu shipment={s} />
        <button onClick={onRemind} className="hover:text-ink hover:underline">
          WhatsApp
        </button>
        <button onClick={handleDelete} disabled={pending} className="hover:text-danger hover:underline">
          Hapus
        </button>
        {delivered && <span className="ml-auto">Sampai {formatEventDate(s.deliveredAt!)}</span>}
      </div>

      {error && (
        <p role="alert" className="mt-2 text-xs text-danger">
          {error}
        </p>
      )}
    </article>
  );
}
