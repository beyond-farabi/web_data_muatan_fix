import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { toShipmentDTO } from "@/lib/shipments";
import { cookies } from "next/headers";
import { Board } from "@/components/Board";
import { parsePreferences, TEXT_COOKIE, THEME_COOKIE } from "@/lib/preferences";

// Server Component: berjalan di server, boleh langsung memanggil Prisma.
// Yang dikirim ke browser hanya hasilnya (HTML + data awal untuk <Board />).
export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/masuk");

  const shipments = await prisma.shipment.findMany({
    where: { userId: user.id },
    orderBy: [{ shipmentDate: "desc" }, { createdAt: "desc" }],
  });

  const store = await cookies();
  const preferences = parsePreferences(store.get(TEXT_COOKIE)?.value, store.get(THEME_COOKIE)?.value);

  return (
    <Board
      userName={user.name}
      initialShipments={shipments.map(toShipmentDTO)}
      preferences={preferences}
    />
  );
}
