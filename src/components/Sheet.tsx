"use client";

import { useEffect, useRef } from "react";

// Kerangka dialog bersama, memakai <dialog> bawaan browser:
// fokus terkunci di dalam, Esc menutup, klik di latar belakang juga menutup.
// Menutup = memanggil onClose; komponen induk lalu berhenti merender dialog ini.
export function Sheet({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    ref.current?.showModal();
  }, []);

  return (
    <dialog
      ref={ref}
      className="sheet"
      onClose={onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      aria-label={title}
    >
      <div className="p-6">
        <h2 className="font-display text-xl font-semibold">{title}</h2>
        {children}
      </div>
    </dialog>
  );
}
