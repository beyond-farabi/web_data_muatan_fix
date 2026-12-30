import Link from "next/link";
import { displayBusinessName } from "@/lib/auth";
import { requirePageUser } from "@/lib/page-context";
import { AppHeader } from "@/components/AppHeader";
import { PasswordForm, ProfileForm, TemplateForm } from "@/components/SettingsForms";

export const metadata = { title: "Pengaturan | Papan Muatan" };

export default async function SettingsPage() {
  const { user, preferences } = await requirePageUser();
  const profile = {
    name: user.name,
    businessName: user.businessName,
    businessPhone: user.businessPhone,
    businessAddress: user.businessAddress,
    reminderTemplate: user.reminderTemplate,
  };

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <AppHeader userName={user.name} preferences={preferences} />

      <div className="mx-auto mt-8 max-w-2xl">
        <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">Pengaturan</h1>
        <p className="mt-2 text-muted">Masuk sebagai {user.email}</p>

        <Section title="Profil usaha" description="Dipakai di kepala nota, kwitansi, dan surat jalan.">
          <ProfileForm profile={profile} />
        </Section>

        <Section
          title="Pesan pengingat"
          description="Tulis dengan gaya Anda sendiri. Pesan ini muncul sebagai pilihan “Pesan saya” saat mengirim WhatsApp."
        >
          <TemplateForm profile={profile} businessName={displayBusinessName(user)} />
        </Section>

        <Section title="Ganti sandi">
          <PasswordForm />
        </Section>

        <Section title="Data Anda" description="Semua catatan dan pembayaran milik akun ini, untuk disimpan sendiri.">
          <div className="flex flex-wrap gap-2">
            <a href="/api/export?format=xlsx" className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-surface">
              Unduh Excel
            </a>
            <a href="/api/export?format=json" className="rounded-lg border border-line px-4 py-2 text-sm font-medium hover:bg-surface">
              Unduh cadangan lengkap (JSON)
            </a>
          </div>
          <p className="mt-3 text-sm text-muted">
            Baca juga{" "}
            <Link href="/privasi" className="underline underline-offset-4 hover:text-ink">
              kebijakan privasi
            </Link>
            .
          </p>
        </Section>
      </div>
    </div>
  );
}

function Section({ title, description, children }: { title: string; description?: string; children: React.ReactNode }) {
  return (
    <section className="mt-10 border-t border-line pt-6">
      <h2 className="font-display text-xl font-semibold">{title}</h2>
      {description && <p className="mt-1 text-sm text-muted">{description}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
