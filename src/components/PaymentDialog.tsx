"use client";

import { useState } from "react";
import { sendJson } from "@/lib/api-client";
import { formatPlainDate, formatRupiah } from "@/lib/format";
import { paidOf, remainingOf, totalOf, type ShipmentDTO } from "@/lib/shipments";
import type { FieldErrors } from "@/lib/validation";
import { Sheet } from "./Sheet";

type Props = {
  shipment: ShipmentDTO;
  today: string;
  onChange: (updated: ShipmentDTO) => void;
  onClose: () => void;
};

export function PaymentDialog({ shipment: s, today, onChange, onClose }: Props) {
  const remaining = remainingOf(s);
  const [amount, setAmount] = useState(remaining > 0 ? String(remaining) : "");
  const [paidOn, setPaidOn] = useState(today);
  const [note, setNote] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  async function addPayment(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrors({});
    setMessage("");
    const result = await sendJson<ShipmentDTO>(`/api/shipments/${s.id}/payments`, "POST", { amount, paidOn, note });
    setPending(false);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage(result.message);
      return;
    }
    onChange(result.data);
    const left = remainingOf(result.data);
    setAmount(left > 0 ? String(left) : "");
    setNote("");
  }

  async function removePayment(paymentId: string, paymentAmount: number) {
    if (!confirm(`Hapus pembayaran ${formatRupiah(paymentAmount)}? Sisa tagihan akan bertambah lagi.`)) return;
    setPending(true);
    const result = await sendJson<ShipmentDTO>(`/api/shipments/${s.id}/payments/${paymentId}`, "DELETE");
    setPending(false);
    if (result.ok) {
      onChange(result.data);
      setAmount(String(remainingOf(result.data)));
    } else setMessage(result.message);
  }

  return (
    <Sheet title="Pembayaran" onClose={onClose}>
      <>
        <p className="mt-1 text-sm text-muted">{s.title}</p>

        <dl className="mt-4 grid grid-cols-3 gap-3 rounded-lg border border-line p-3 text-sm tabular">
          <div>
            <dt className="text-xs text-muted">Total</dt>
            <dd className="font-semibold">{formatRupiah(totalOf(s))}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Sudah dibayar</dt>
            <dd className="font-semibold">{formatRupiah(paidOf(s))}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted">Sisa</dt>
            <dd className={`font-semibold ${remaining === 0 ? "text-stamp" : ""}`}>
              {remaining === 0 ? "Lunas" : formatRupiah(remaining)}
            </dd>
          </div>
        </dl>

        {s.payments.length > 0 && (
          <ul className="mt-4 divide-y divide-line text-sm">
            {s.payments.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 py-2">
                <div>
                  <p className="tabular font-medium">{formatRupiah(p.amount)}</p>
                  <p className="text-xs text-muted">
                    {formatPlainDate(p.paidOn)}
                    {p.note ? `, ${p.note}` : ""}
                  </p>
                </div>
                <button
                  onClick={() => removePayment(p.id, p.amount)}
                  disabled={pending}
                  className="text-xs text-muted hover:text-danger hover:underline"
                >
                  Hapus
                </button>
              </li>
            ))}
          </ul>
        )}

        {remaining > 0 && (
          <form onSubmit={addPayment} noValidate className="mt-5 border-t border-line pt-5">
            <p className="text-sm font-medium">Catat uang masuk</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1 block text-sm">Jumlah (Rp)</span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  className="field tabular"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  aria-invalid={errors.amount ? true : undefined}
                />
                {errors.amount && <span className="mt-1 block text-xs text-danger">{errors.amount}</span>}
              </label>
              <label className="block">
                <span className="mb-1 block text-sm">Tanggal diterima</span>
                <input type="date" className="field" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />
                {errors.paidOn && <span className="mt-1 block text-xs text-danger">{errors.paidOn}</span>}
              </label>
              <label className="block sm:col-span-2">
                <span className="mb-1 block text-sm">
                  Keterangan <span className="text-muted">(opsional)</span>
                </span>
                <input className="field" value={note} onChange={(e) => setNote(e.target.value)} />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setAmount(String(remaining))}
                className="rounded-md border border-line px-3 py-1.5 text-xs text-muted hover:text-ink"
              >
                Isi pelunasan {formatRupiah(remaining)}
              </button>
            </div>
            {message && Object.keys(errors).length === 0 && (
              <p role="alert" className="mt-3 text-sm text-danger">
                {message}
              </p>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-muted hover:text-ink">
                Tutup
              </button>
              <button
                type="submit"
                disabled={pending}
                className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-board disabled:opacity-60"
              >
                {pending ? "Menyimpan..." : "Simpan pembayaran"}
              </button>
            </div>
          </form>
        )}

        {remaining === 0 && (
          <div className="mt-6 flex justify-end">
            <button onClick={onClose} className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-board">
              Tutup
            </button>
          </div>
        )}
      </>
    </Sheet>
  );
}
