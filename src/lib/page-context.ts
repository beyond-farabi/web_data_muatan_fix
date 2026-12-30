import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "./auth";
import { parsePreferences, TEXT_COOKIE, THEME_COOKIE } from "./preferences";

// Dipakai setiap halaman yang butuh login: ambil user (atau lempar ke /masuk)
// sekaligus pengaturan tampilan untuk header.
export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");

  const store = await cookies();
  const preferences = parsePreferences(store.get(TEXT_COOKIE)?.value, store.get(THEME_COOKIE)?.value);

  return { user, preferences };
}
