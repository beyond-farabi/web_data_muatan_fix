"use client";

import { useState } from "react";
import Link from "next/link";
import { sendJson } from "@/lib/api-client";
import { formatPhone, normalizePhone, whatsappLink } from "@/lib/phone";
import { PRESETS, renderTemplate, templateValues } from "@/lib/reminder";
import { isOverdue, paymentStatus, type ShipmentDTO } from "@/lib/shipments";
import { Sheet } from "./Sheet";

export type Business = { name: string; template: string | null };

type Option = { id: string; label: string; text: string };

// Pilihan template yang masuk akal untuk catatan ini:
// "Terima kasih" hanya untuk yang lunas, "Lewat jatuh tempo" hanya untuk yang terlambat.
function optionsFor(s: ShipmentDTO, today: string, business: Business): Option[] {
  const paid = paymentStatus(s) === "paid";
  const options: Option[] = PRESETS.filter((p) => {
    if (p.id === "terima-kasih") return paid;
    if (p.id === "terlambat") return !paid && isOverdue(s, today);
    return !paid;
  }).map((p) => ({ id: p.id, label: p.label, text: p.text }));
  if (business.template) options.push({ id: "milik-saya", label: "Pesan saya", text: business.template });
  return options;
}

function defaultOption(options: Option[]) {
  return (
    options.find((o) => o.id === "terima-kasih") ??
    options.find((o) => o.id === "terlambat") ??
    options.find((o) => o.id === "milik-saya") ??
    options[0]
  );
}

type Props = {
  shipment: ShipmentDTO;
  today: string;
  business: Business;
  onChange?: (updated: ShipmentDTO) => void;
  onClose: () => void;
};

export function ReminderDialog({ shipment: s, today, business, onChange, onClose }: Props) {
  const options = optionsFor(s, today, business);
  const values = templateValues(s, business.name);
  const [optionId, setOptionId] = useState(defaultOption(options).id);
  const [text, setText] = useState(renderTemplate(defaultOption(options).text, values));
  const [phone, setPhone] = useState(s.ownerPhone ? formatPhone(s.ownerPhone) : "");
  const [copied, setCopied] = useState(false);

  const normalized = phone.trim() ? normalizePhone(phone) : null;
  const phoneInvalid = phone.trim() !== "" && normalized === null;

  function choose(option: Option) {
    setOptionId(option.id);
    setText(renderTemplate(option.text, values));
  }

  // Nomor baru disimpan ke catatan supaya lain kali tidak perlu diketik ulang.
  function rememberPhone() {
    if (normalized && normalized !== s.ownerPhone) {
      sendJson<ShipmentDTO>(`/api/shipments/${s.id}`, "PATCH", { ownerPhone: normalized }).then((result) => {
        if (result.ok) onChange?.(result.data);
      });
    }
  }

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Sheet title="Kirim pesan WhatsApp" onClose={onClose}>
      <>
        <p className="mt-1 text-sm text-muted">
          Untuk {s.owner}, catatan {s.title}
        </p>

        <div role="group" aria-label="Pilih template" className="mt-4 flex flex-wrap gap-1.5">
          {options.map((option) => (
            <button
              key={option.id}
              type="button"
              onClick={() => choose(option)}
              aria-pressed={option.id === optionId}
              className={`rounded-md border px-3 py-1.5 text-sm ${
                option.id === optionId ? "border-ink bg-ink text-board" : "border-line text-muted hover:text-ink"
              }`}
            >
              {option.label}
            </button>
          ))}
        </div>

        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium">Isi pesan</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={7}
            className="field resize-y leading-relaxed"
          />
          <span className="mt-1 block text-xs text-muted">
            Boleh diubah sebelum dikirim.{" "}
            <Link href="/pengaturan" className="underline underline-offset-2 hover:text-ink">
              Atur pesan saya
            </Link>
          </span>
        </label>

        <label className="mt-4 block">
          <span className="mb-1 block text-sm font-medium">
            Nomor WhatsApp {s.owner} <span className="font-normal text-muted">(opsional)</span>
          </span>
          <input
            type="tel"
            inputMode="tel"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            aria-invalid={phoneInvalid ? true : undefined}
            className="field tabular"
          />
          <span className={`mt-1 block text-xs ${phoneInvalid ? "text-danger" : "text-muted"}`}>
            {phoneInvalid
              ? "Nomor tidak valid, contoh: 0812 3456 7890"
              : normalized
                ? "Nomor ini akan disimpan ke catatan."
                : "Kalau dikosongkan, Anda memilih kontak sendiri di WhatsApp."}
          </span>
        </label>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          <button type="button" onClick={onClose} className="rounded-lg px-4 py-2 text-sm font-medium text-muted hover:text-ink">
            Batal
          </button>
          <button
            type="button"
            onClick={copy}
            className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-board"
          >
            {copied ? "Tersalin" : "Salin pesan"}
          </button>
          <a
            href={phoneInvalid ? undefined : whatsappLink(text, normalized)}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={phoneInvalid || undefined}
            onClick={(e) => {
              if (phoneInvalid) {
                e.preventDefault();
                return;
              }
              rememberPhone();
              onClose();
            }}
            className="rounded-lg bg-ink px-4 py-2 text-sm font-medium text-board aria-disabled:opacity-50"
          >
            Buka WhatsApp
          </a>
        </div>
      </>
    </Sheet>
  );
}
