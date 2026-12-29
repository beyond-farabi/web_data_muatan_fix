"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { sendJson } from "@/lib/api-client";
import type { FieldErrors } from "@/lib/validation";

type Mode = "login" | "register";

const copy = {
  login: {
    heading: "Masuk ke papan",
    submit: "Masuk",
    pending: "Memeriksa...",
    switchText: "Belum punya akun?",
    switchLink: "Daftar",
    switchHref: "/daftar",
    endpoint: "/api/auth/login",
  },
  register: {
    heading: "Buat akun baru",
    submit: "Buat akun",
    pending: "Membuat akun...",
    switchText: "Sudah punya akun?",
    switchLink: "Masuk",
    switchHref: "/masuk",
    endpoint: "/api/auth/register",
  },
} as const;

export function AuthForm({ mode }: { mode: Mode }) {
  const text = copy[mode];
  const router = useRouter();
  const [values, setValues] = useState({ name: "", email: "", password: "" });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);

  function update(field: keyof typeof values, value: string) {
    setValues((prev) => ({ ...prev, [field]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setMessage("");
    setErrors({});

    const body =
      mode === "login" ? { email: values.email, password: values.password } : values;
    const result = await sendJson(text.endpoint, "POST", body);

    if (!result.ok) {
      setErrors(result.errors);
      setMessage(result.message);
      setPending(false);
      return;
    }

    // replace, bukan push: tombol Back tidak kembali ke halaman login
    router.replace("/");
    router.refresh();
  }

  return (
    <div className="note w-full max-w-sm px-7 pb-7 pt-9" style={{ ["--tilt" as string]: "-1deg" }}>
      <h1 className="font-display text-2xl font-semibold">{text.heading}</h1>
      <p className="mt-1 text-sm text-muted">
        Catatan pengiriman barang, lengkap dengan sopir, pemilik, dan status bayar.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        {mode === "register" && (
          <Field
            label="Nama"
            name="name"
            autoComplete="name"
            value={values.name}
            error={errors.name}
            onChange={(v) => update("name", v)}
          />
        )}
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={values.email}
          error={errors.email}
          onChange={(v) => update("email", v)}
        />
        <Field
          label="Kata sandi"
          name="password"
          type="password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          hint={mode === "register" ? "Minimal 8 karakter" : undefined}
          value={values.password}
          error={errors.password}
          onChange={(v) => update("password", v)}
        />

        {message && Object.keys(errors).length === 0 && (
          <p role="alert" className="text-sm text-danger">
            {message}
          </p>
        )}

        <button
          type="submit"
          disabled={pending}
          className="w-full rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-board transition-opacity disabled:opacity-60"
        >
          {pending ? text.pending : text.submit}
        </button>
      </form>

      <p className="mt-5 text-sm text-muted">
        {text.switchText}{" "}
        <Link href={text.switchHref} className="font-medium text-ink underline underline-offset-4">
          {text.switchLink}
        </Link>
      </p>
    </div>
  );
}

type FieldProps = {
  label: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
  autoComplete?: string;
  error?: string;
  hint?: string;
};

function Field({ label, name, value, onChange, type = "text", autoComplete, error, hint }: FieldProps) {
  const describedBy = error ? `${name}-error` : hint ? `${name}-hint` : undefined;
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      <input
        name={name}
        type={type}
        value={value}
        autoComplete={autoComplete}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        className="field"
      />
      {error ? (
        <span id={`${name}-error`} className="mt-1 block text-xs text-danger">
          {error}
        </span>
      ) : hint ? (
        <span id={`${name}-hint`} className="mt-1 block text-xs text-muted">
          {hint}
        </span>
      ) : null}
    </label>
  );
}
