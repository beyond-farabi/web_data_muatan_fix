"use client";

import { useEffect, useRef, useState } from "react";
import { sendJson } from "@/lib/api-client";
import { formatRupiah, toDateInputValue, todayInputValue } from "@/lib/format";
import { formatPhone } from "@/lib/phone";
import type { ShipmentDTO } from "@/lib/shipments";
import type { FieldErrors } from "@/lib/validation";

type Values = {
  title: string;
  shipmentDate: string;
  itemName: string;
  quantity: string;
  pricePerUnit: string;
  driver: string;
  owner: string;
  ownerPhone: string;
  dueDate: string;
};

function initialValues(s: ShipmentDTO | null): Values {
  if (!s) {
    return {
      title: "",
      shipmentDate: todayInputValue(),
      itemName: "",
      quantity: "",
      pricePerUnit: "",
      driver: "",
      owner: "",
      ownerPhone: "",
      dueDate: "",
    };
  }
  return {
    title: s.title,
    shipmentDate: toDateInputValue(s.shipmentDate),
    itemName: s.itemName,
    quantity: String(s.quantity),
    pricePerUnit: String(s.pricePerUnit),
    driver: s.driver,
    owner: s.owner,
    ownerPhone: s.ownerPhone ? formatPhone(s.ownerPhone) : "",
    dueDate: s.dueDate ? toDateInputValue(s.dueDate) : "",
  };
}

type Props = {
  shipment: ShipmentDTO | null; // null = catatan baru
  onClose: () => void;
  onSaved: (saved: ShipmentDTO) => void;
};

export function ShipmentDialog({ shipment, onClose, onSaved }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [values, setValues] = useState<Values>(() => initialValues(shipment));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const isNew = shipment === null;

  // <dialog> bawaan browser: fokus terkunci di dalam, Esc menutup, latar belakang tidak bisa diklik.
  useEffect(() => {
    dialogRef.current?.showModal();
  }, []);

  function update(field: keyof Values, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  const quantity = Number(values.quantity);
  const price = Number(values.pricePerUnit);
  const previewTotal =
    Number.isInteger(quantity) && Number.isInteger(price) && quantity > 0 && price > 0
      ? formatRupiah(quantity * price)
      : null;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setErrors({});
    setMessage("");

    const result = isNew
      ? await sendJson<ShipmentDTO>("/api/shipments", "POST", values)
      : await sendJson<ShipmentDTO>(`/api/shipments/${shipment.id}`, "PATCH", values);

    setPending(false);
    if (result.ok) {
      onSaved(result.data);
    } else {
      setErrors(result.errors);
      setMessage(result.message);
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className="sheet"
      onClose={onClose}
      onClick={(e) => {
        // klik di luar kotak (di backdrop) menutup dialog
        if (e.target === dialogRef.current) dialogRef.current?.close();
      }}
      aria-labelledby="shipment-dialog-title"
    >
      <form onSubmit={handleSubmit} noValidate className="p-6">
        <h2 id="shipment-dialog-title" className="font-display text-xl font-semibold">
          {isNew ? "Catatan baru" : "Ubah catatan"}
        </h2>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Field label="Judul" className="sm:col-span-2" error={errors.title}>
            <input
              className="field"
              value={values.title}
              onChange={(e) => update("title", e.target.value)}
              aria-invalid={errors.title ? true : undefined}
              autoFocus
            />
          </Field>
          <Field label="Tanggal" error={errors.shipmentDate}>
            <input
              type="date"
              className="field"
              value={values.shipmentDate}
              onChange={(e) => update("shipmentDate", e.target.value)}
              aria-invalid={errors.shipmentDate ? true : undefined}
            />
          </Field>
          <Field label="Jenis barang" error={errors.itemName}>
            <input
              className="field"
              value={values.itemName}
              onChange={(e) => update("itemName", e.target.value)}
              aria-invalid={errors.itemName ? true : undefined}
            />
          </Field>
          <Field label="Jumlah barang" error={errors.quantity}>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              className="field tabular"
              value={values.quantity}
              onChange={(e) => update("quantity", e.target.value)}
              aria-invalid={errors.quantity ? true : undefined}
            />
          </Field>
          <Field label="Harga satuan (Rp)" error={errors.pricePerUnit}>
            <input
              type="number"
              inputMode="numeric"
              min={1}
              className="field tabular"
              value={values.pricePerUnit}
              onChange={(e) => update("pricePerUnit", e.target.value)}
              aria-invalid={errors.pricePerUnit ? true : undefined}
            />
          </Field>
          <Field label="Sopir" error={errors.driver}>
            <input
              className="field"
              value={values.driver}
              onChange={(e) => update("driver", e.target.value)}
              aria-invalid={errors.driver ? true : undefined}
            />
          </Field>
          <Field label="Pemilik" error={errors.owner}>
            <input
              className="field"
              value={values.owner}
              onChange={(e) => update("owner", e.target.value)}
              aria-invalid={errors.owner ? true : undefined}
            />
          </Field>
          <Field label="WhatsApp pemilik (opsional)" error={errors.ownerPhone}>
            <input
              type="tel"
              inputMode="tel"
              className="field tabular"
              value={values.ownerPhone}
              onChange={(e) => update("ownerPhone", e.target.value)}
              aria-invalid={errors.ownerPhone ? true : undefined}
            />
          </Field>
          <Field label="Jatuh tempo (opsional)" error={errors.dueDate}>
            <input
              type="date"
              className="field"
              value={values.dueDate}
              onChange={(e) => update("dueDate", e.target.value)}
              aria-invalid={errors.dueDate ? true : undefined}
            />
          </Field>
        </div>

        <p className="mt-5 text-sm text-muted">
          Total{" "}
          <span className="tabular font-semibold text-ink">{previewTotal ?? "–"}</span>
        </p>

        {message && Object.keys(errors).length === 0 && (
          <p role="alert" className="mt-3 text-sm text-danger">
            {message}
          </p>
        )}

        <div className="mt-6 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            className="rounded-lg px-4 py-2 text-sm font-medium text-muted hover:text-ink"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={pending}
            className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-board disabled:opacity-60"
          >
            {pending ? "Menyimpan..." : isNew ? "Simpan catatan" : "Simpan perubahan"}
          </button>
        </div>
      </form>
    </dialog>
  );
}

function Field({
  label,
  error,
  className = "",
  children,
}: {
  label: string;
  error?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error && <span className="mt-1 block text-xs text-danger">{error}</span>}
    </label>
  );
}
