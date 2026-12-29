"use client";

import { useState } from "react";
import { sendJson } from "@/lib/api-client";
import { formatEventDate, formatRupiah, formatShipmentDate } from "@/lib/format";
import { totalOf, type ShipmentDTO } from "@/lib/shipments";

// Kemiringan kecil yang selalu sama untuk catatan yang sama (diturunkan dari id),
// supaya papan terasa ditempel tangan tapi tidak "menari" setiap render ulang.
function tiltFor(id: string) {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ((Math.abs(hash) % 25) - 12) / 10; // -1.2deg .. 1.2deg
}

type Props = {
  shipment: ShipmentDTO;
  onChange: (updated: ShipmentDTO) => void;
  onDelete: (id: string) => void;
  onEdit: () => void;
};

export function ShipmentNote({ shipment: s, onChange, onDelete, onEdit }: Props) {
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const delivered = Boolean(s.deliveredAt);
  const paid = Boolean(s.paidAt);

  async function patch(body: { delivered?: boolean; paid?: boolean }) {
    setPending(true);
    setError("");
    const result = await sendJson<ShipmentDTO>(`/api/shipments/${s.id}`, "PATCH", body);
    setPending(false);
    if (result.ok) onChange(result.data);
    else setError(result.message);
  }

  async function handleDelete() {
    if (!confirm(`Hapus catatan "${s.title}"? Tindakan ini tidak bisa dibatalkan.`)) return;
    setPending(true);
    const result = await sendJson(`/api/shipments/${s.id}`, "DELETE");
    if (result.ok) onDelete(s.id);
    else {
      setPending(false);
      setError(result.message);
    }
  }

  function handleUnpay() {
    if (confirm("Batalkan status lunas untuk catatan ini?")) patch({ paid: false });
  }

  return (
    <article
      className="note px-5 pb-4 pt-6"
      data-delivered={delivered}
      aria-busy={pending}
      style={{ ["--tilt" as string]: `${tiltFor(s.id)}deg` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="strikeable font-display text-lg font-semibold leading-snug break-words">
            {s.title}
          </h2>
          <p className="mt-0.5 text-sm text-muted">{formatShipmentDate(s.shipmentDate)}</p>
        </div>
        <label className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-md py-1 text-xs text-muted">
          <input
            type="checkbox"
            checked={delivered}
            disabled={pending}
            onChange={(e) => patch({ delivered: e.target.checked })}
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

      <div className="mt-4 flex items-end justify-between gap-3 border-t border-dashed border-current/15 pt-3">
        <div>
          <p className="text-xs text-muted">Total</p>
          <p className="strikeable tabular text-lg font-semibold">{formatRupiah(totalOf(s))}</p>
        </div>
        {paid ? (
          <button
            onClick={handleUnpay}
            disabled={pending}
            title={`Lunas ${formatEventDate(s.paidAt!)}. Klik untuk membatalkan.`}
            className="stamp text-sm"
          >
            LUNAS
          </button>
        ) : (
          <button
            onClick={() => patch({ paid: true })}
            disabled={pending}
            className="rounded-md border border-current/25 px-3 py-1.5 text-sm font-medium hover:bg-black/5 disabled:opacity-50"
          >
            Tandai lunas
          </button>
        )}
      </div>

      <div className="mt-3 flex items-center gap-4 text-xs text-muted">
        <button onClick={onEdit} disabled={pending} className="hover:text-ink hover:underline">
          Ubah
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
