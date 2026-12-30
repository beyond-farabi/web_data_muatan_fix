"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";
import { formatPhone } from "@/lib/phone";
import { PLACEHOLDERS, PRESETS, renderTemplate, type TemplateValues } from "@/lib/reminder";
import type { FieldErrors } from "@/lib/validation";

type Profile = {
  name: string;
  businessName: string | null;
  businessPhone: string | null;
  businessAddress: string | null;
  reminderTemplate: string | null;
};

// Satu hook kecil untuk tiga form di halaman ini: kirim, tampilkan error per kolom,
// lalu tampilkan "Tersimpan" sebentar.
function useSave() {
  const router = useRouter();
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [saved, setSaved] = useState(false);
  const [pending, setPending] = useState(false);

  async function save(url: string, method: "PATCH" | "POST", body: unknown) {
    setPending(true);
    setErrors({});
    setMessage("");
    setSaved(false);
    const result = await sendJson(url, method, body);
    setPending(false);
    if (!result.ok) {
      setErrors(result.errors);
      setMessage(result.message);
      return false;
    }
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    router.refresh();
    return true;
  }

  return { errors, message, saved, pending, save };
}

function Status({ saved, message, errors }: { saved: boolean; message: string; errors: FieldErrors }) {
  if (saved) return <span className="text-sm text-stamp">Tersimpan</span>;
  if (message && Object.keys(errors).length === 0)
    return (
      <span role="alert" className="text-sm text-danger">
        {message}
      </span>
    );
  return null;
}

function Field({
  label,
  hint,
  error,
  children,
}: {
  label: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-xs text-danger">{error}</span>
      ) : hint ? (
        <span className="mt-1 block text-xs text-muted">{hint}</span>
      ) : null}
    </label>
  );
}

const button = "rounded-lg bg-ink px-4 py-2 text-sm font-medium text-board disabled:opacity-60";

export function ProfileForm({ profile }: { profile: Profile }) {
  const { errors, message, saved, pending, save } = useSave();
  const [values, setValues] = useState({
    name: profile.name,
    businessName: profile.businessName ?? "",
    businessPhone: profile.businessPhone ? formatPhone(profile.businessPhone) : "",
    businessAddress: profile.businessAddress ?? "",
  });
  const set = (key: keyof typeof values) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setValues((v) => ({ ...v, [key]: e.target.value }));

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save("/api/account", "PATCH", values);
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <Field label="Nama Anda" error={errors.name}>
        <input className="field" value={values.name} onChange={set("name")} autoComplete="name" />
      </Field>
      <Field label="Nama usaha" hint="Tampil di kepala nota dan di akhir pesan WhatsApp" error={errors.businessName}>
        <input className="field" value={values.businessName} onChange={set("businessName")} />
      </Field>
      <Field label="Nomor HP usaha" error={errors.businessPhone}>
        <input className="field tabular" type="tel" inputMode="tel" value={values.businessPhone} onChange={set("businessPhone")} />
      </Field>
      <Field label="Alamat usaha" error={errors.businessAddress}>
        <input className="field" value={values.businessAddress} onChange={set("businessAddress")} />
      </Field>
      <div className="flex items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Menyimpan..." : "Simpan profil"}
        </button>
        <Status saved={saved} message={message} errors={errors} />
      </div>
    </form>
  );
}

// Contoh isi untuk pratinjau, supaya pengguna langsung melihat hasil penandanya.
const SAMPLE: TemplateValues = {
  pemilik: "Pak Ahmad",
  judul: "Kirim ke Selong",
  tanggal: "28 Desember 2026",
  barang: "Genteng",
  jumlah: "500",
  total: "Rp 2.250.000",
  dibayar: "Rp 1.000.000",
  sisa: "Rp 1.250.000",
  jatuh_tempo: "5 Januari 2027",
  nama_usaha: "Usaha Anda",
};

export function TemplateForm({ profile, businessName }: { profile: Profile; businessName: string }) {
  const { errors, message, saved, pending, save } = useSave();
  const [text, setText] = useState(profile.reminderTemplate ?? PRESETS[0].text);

  function insert(key: string) {
    setText((t) => `${t}{${key}}`);
  }

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save("/api/account", "PATCH", { name: profile.name, reminderTemplate: text });
      }}
    >
      <Field label="Pesan saya" error={errors.reminderTemplate}>
        <textarea value={text} onChange={(e) => setText(e.target.value)} rows={6} className="field resize-y leading-relaxed" />
      </Field>

      <p className="mt-3 text-xs text-muted">Klik untuk menambahkan penanda. Penanda diganti otomatis dengan isi catatan.</p>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {PLACEHOLDERS.map((p) => (
          <button
            key={p.key}
            type="button"
            onClick={() => insert(p.key)}
            title={p.hint}
            className="rounded-md border border-line px-2 py-1 text-xs text-muted hover:text-ink"
          >
            {`{${p.key}}`}
          </button>
        ))}
      </div>

      <div className="mt-4 rounded-lg border border-dashed border-line p-3">
        <p className="text-xs text-muted">Pratinjau dengan contoh</p>
        <p className="mt-1 whitespace-pre-line text-sm">{renderTemplate(text, { ...SAMPLE, nama_usaha: businessName })}</p>
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Menyimpan..." : "Simpan pesan"}
        </button>
        {profile.reminderTemplate && (
          <button
            type="button"
            disabled={pending}
            onClick={async () => {
              if (await save("/api/account", "PATCH", { name: profile.name, reminderTemplate: "" })) {
                setText(PRESETS[0].text);
              }
            }}
            className="text-sm text-muted hover:text-ink hover:underline"
          >
            Hapus pesan saya
          </button>
        )}
        <Status saved={saved} message={message} errors={errors} />
      </div>
    </form>
  );
}

export function PasswordForm() {
  const { errors, message, saved, pending, save } = useSave();
  const [values, setValues] = useState({ currentPassword: "", newPassword: "" });

  return (
    <form
      noValidate
      onSubmit={async (e) => {
        e.preventDefault();
        if (await save("/api/auth/password", "POST", values)) setValues({ currentPassword: "", newPassword: "" });
      }}
      className="grid gap-4 sm:grid-cols-2"
    >
      <Field label="Sandi lama" error={errors.currentPassword}>
        <input
          type="password"
          autoComplete="current-password"
          className="field"
          value={values.currentPassword}
          onChange={(e) => setValues((v) => ({ ...v, currentPassword: e.target.value }))}
        />
      </Field>
      <Field label="Sandi baru" hint="Minimal 8 karakter" error={errors.newPassword}>
        <input
          type="password"
          autoComplete="new-password"
          className="field"
          value={values.newPassword}
          onChange={(e) => setValues((v) => ({ ...v, newPassword: e.target.value }))}
        />
      </Field>
      <div className="flex flex-wrap items-center gap-3 sm:col-span-2">
        <button type="submit" disabled={pending} className={button}>
          {pending ? "Mengganti..." : "Ganti sandi"}
        </button>
        <Status saved={saved} message={message} errors={errors} />
        <span className="text-xs text-muted">Perangkat lain yang sedang masuk akan dikeluarkan.</span>
      </div>
    </form>
  );
}
