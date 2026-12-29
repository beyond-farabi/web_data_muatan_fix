import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { AuthForm } from "@/components/AuthForm";

export const metadata = { title: "Masuk | Papan Muatan" };

export default async function LoginPage() {
  // Sudah login? Tidak perlu melihat halaman ini.
  if (await getCurrentUser()) redirect("/");

  return (
    <main className="grid min-h-dvh place-items-center px-4 py-12">
      <AuthForm mode="login" />
    </main>
  );
}
