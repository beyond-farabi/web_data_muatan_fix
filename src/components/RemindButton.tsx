"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { ShipmentDTO } from "@/lib/shipments";
import { ReminderDialog, type Business } from "./ReminderDialog";

// Tombol WhatsApp untuk halaman yang dirender server (Rekap).
// Halaman Rekap tidak punya state catatan di browser, jadi setelah nomor HP
// tersimpan, halaman diminta ulang dari server dengan router.refresh().
export function RemindButton({ shipment, today, business }: { shipment: ShipmentDTO; today: string; business: Business }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded-md border border-line px-3 py-1.5 text-xs font-medium hover:bg-board"
      >
        WhatsApp
      </button>
      {open && (
        <ReminderDialog
          shipment={shipment}
          today={today}
          business={business}
          onChange={() => router.refresh()}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
