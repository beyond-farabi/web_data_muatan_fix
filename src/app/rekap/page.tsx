import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { displayBusinessName } from "@/lib/auth";
import { formatPlainDate, formatRupiah, todayInputValue } from "@/lib/format";
import { requirePageUser } from "@/lib/page-context";
import { availableMonths, filterByMonth, formatMonth, summarizeByOwner, totals } from "@/lib/report";
import { daysLate, isOverdue, remainingOf, toShipmentDTO, withPayments } from "@/lib/shipments";
import { AppHeader } from "@/components/AppHeader";
import { RemindButton } from "@/components/RemindButton";

export const metadata = { title: "Rekap | Papan Muatan" };

export default async function ReportPage({ searchParams }: PageProps<"/rekap">) {
  const { user, preferences } = await requirePageUser();
  const params = await searchParams;
  const today = todayInputValue();

  const all = (
    await prisma.shipment.findMany({
      where: { userId: user.id },
      include: withPayments,
      orderBy: { shipmentDate: "desc" },
    })
  ).map(toShipmentDTO);

  const months = availableMonths(all);
  // ?bulan=2026-12. Nilai yang tidak dikenal diabaikan, jatuh ke "Semua".
  const month = typeof params.bulan === "string" && months.includes(params.bulan) ? params.bulan : null;
  const shipments = filterByMonth(all, month);
  const rows = summarizeByOwner(shipments, today);
  const sum = totals(rows);
  const overdue = shipments.filter((s) => isOverdue(s, today)).sort((a, b) => a.dueDate!.localeCompare(b.dueDate!));
  const business = { name: displayBusinessName(user), template: user.reminderTemplate };
  const exportQuery = month ? `&bulan=${month}` : "";

  return (
    <div className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:px-6">
      <AppHeader userName={user.name} preferences={preferences} />

      <section className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">Rekap piutang</h1>
          <p className="mt-2 text-muted">
            {month ? `Pengiriman bulan ${formatMonth(month)}.` : "Semua pengiriman."} Siapa yang masih punya tagihan, dan
            berapa.
          </p>
        </div>
        {shipments.length > 0 && (
          <a
            href={`/api/export?format=xlsx${exportQuery}`}
            className="rounded-lg bg-ink px-4 py-2.5 text-sm font-medium text-board"
          >
            Unduh Excel
          </a>
        )}
      </section>

      {months.length > 0 && (
        <nav aria-label="Pilih bulan" className="mt-6 flex flex-wrap gap-1.5 text-sm">
          <MonthLink href="/rekap" active={month === null} label="Semua" />
          {months.map((m) => (
            <MonthLink key={m} href={`/rekap?bulan=${m}`} active={m === month} label={formatMonth(m)} />
          ))}
        </nav>
      )}

      {shipments.length === 0 ? (
        <p className="mt-16 text-center text-muted">
          Belum ada catatan. <Link href="/" className="underline underline-offset-4">Kembali ke papan</Link>
        </p>
      ) : (
        <>
          <dl className="mt-8 grid grid-cols-[repeat(auto-fit,minmax(min(100%,12rem),1fr))] gap-px overflow-hidden rounded-xl border border-line bg-line">
            <Stat label="Total tagihan" value={formatRupiah(sum.billed)} />
            <Stat label="Sudah diterima" value={formatRupiah(sum.paid)} />
            <Stat label="Sisa piutang" value={formatRupiah(sum.remaining)} strong />
            <Stat label="Lewat jatuh tempo" value={formatRupiah(sum.overdue)} danger={sum.overdue > 0} />
          </dl>

          <section className="mt-10">
            <h2 className="font-display text-xl font-semibold">Per pemilik</h2>
            <div className="mt-3 overflow-x-auto rounded-xl border border-line bg-surface">
              <table className="w-full min-w-[36rem] text-sm">
                <thead className="text-left text-muted">
                  <tr className="border-b border-line">
                    <th className="px-4 py-2.5 font-medium">Pemilik</th>
                    <th className="px-4 py-2.5 text-right font-medium">Catatan</th>
                    <th className="px-4 py-2.5 text-right font-medium">Tagihan</th>
                    <th className="px-4 py-2.5 text-right font-medium">Dibayar</th>
                    <th className="px-4 py-2.5 text-right font-medium">Sisa</th>
                  </tr>
                </thead>
                <tbody className="tabular [&_td+td]:whitespace-nowrap">
                  {rows.map((r) => (
                    <tr key={r.owner} className="border-b border-line last:border-0">
                      <td className="px-4 py-2.5 font-medium">{r.owner}</td>
                      <td className="px-4 py-2.5 text-right">{r.count}</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(r.billed)}</td>
                      <td className="px-4 py-2.5 text-right">{formatRupiah(r.paid)}</td>
                      <td className={`px-4 py-2.5 text-right font-semibold ${r.remaining === 0 ? "text-stamp" : r.overdue > 0 ? "text-danger" : ""}`}>
                        {r.remaining === 0 ? "Lunas" : formatRupiah(r.remaining)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {overdue.length > 0 && (
            <section className="mt-10">
              <h2 className="font-display text-xl font-semibold">Lewat jatuh tempo</h2>
              <ul className="mt-3 divide-y divide-line rounded-xl border border-line bg-surface">
                {overdue.map((s) => (
                  <li key={s.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3 text-sm">
                    <div className="min-w-0">
                      <p className="font-medium">
                        {s.owner}
                        <span className="font-normal text-muted">, {s.title}</span>
                      </p>
                      <p className="text-xs text-danger">
                        Jatuh tempo {formatPlainDate(s.dueDate!)}, lewat {daysLate(s.dueDate!, today)} hari
                      </p>
                    </div>
                    <div className="flex items-center gap-4">
                      <span className="tabular font-semibold">{formatRupiah(remainingOf(s))}</span>
                      <RemindButton shipment={s} today={today} business={business} />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}
    </div>
  );
}

function MonthLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={`rounded-md border px-3 py-1.5 ${active ? "border-ink bg-ink text-board" : "border-line text-muted hover:text-ink"}`}
    >
      {label}
    </Link>
  );
}

function Stat({ label, value, strong, danger }: { label: string; value: string; strong?: boolean; danger?: boolean }) {
  return (
    <div className="bg-surface px-4 py-3">
      <dt className="text-xs text-muted">{label}</dt>
      <dd className={`mt-1 whitespace-nowrap tabular ${strong ? "text-lg font-semibold" : "font-medium"} ${danger ? "text-danger" : ""}`}>
        {value}
      </dd>
    </div>
  );
}
