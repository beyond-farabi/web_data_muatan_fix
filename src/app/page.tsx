import { prisma } from "@/lib/prisma";
import { displayBusinessName } from "@/lib/auth";
import { todayInputValue } from "@/lib/format";
import { requirePageUser } from "@/lib/page-context";
import { toShipmentDTO, withPayments } from "@/lib/shipments";
import { Board } from "@/components/Board";

// Server Component: berjalan di server, boleh langsung memanggil Prisma.
// Yang dikirim ke browser hanya hasilnya (HTML + data awal untuk <Board />).
export default async function HomePage() {
  const { user, preferences } = await requirePageUser();

  const shipments = await prisma.shipment.findMany({
    where: { userId: user.id },
    include: withPayments,
    orderBy: [{ shipmentDate: "desc" }, { createdAt: "desc" }],
  });

  return (
    <Board
      userName={user.name}
      preferences={preferences}
      initialShipments={shipments.map(toShipmentDTO)}
      // "Hari ini" ditentukan server (WIB), supaya server dan browser sepakat
      // catatan mana yang sudah lewat jatuh tempo.
      today={todayInputValue()}
      business={{ name: displayBusinessName(user), template: user.reminderTemplate }}
    />
  );
}
