import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { generateTimeSlots, getBusinessWindow, getCurrentBusinessDate } from "@/lib/business";

const STATUS_COLOR: Record<string, string> = {
  PENDING_DEPOSIT: "bg-amber-400",
  CONFIRMED: "bg-emerald-500",
  COMPLETED: "bg-zinc-400",
  NO_SHOW: "bg-red-300",
};

export default async function AdminDashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string }>;
}) {
  const { date } = await searchParams;
  const businessDate = date || getCurrentBusinessDate();
  const { openAt, closeAt } = getBusinessWindow(businessDate);
  const totalMinutes = (closeAt.getTime() - openAt.getTime()) / 60000;
  const hourMarks = generateTimeSlots().filter((_, i) => i % 2 === 0);

  const [tables, reservations] = await Promise.all([
    prisma.table.findMany({ where: { isActive: true }, orderBy: { sortOrder: "asc" } }),
    prisma.reservation.findMany({
      where: { businessDate, status: { not: "CANCELLED" } },
      include: { tables: true },
    }),
  ]);

  return (
    <div>
      <form className="mb-4 flex items-center gap-2">
        <input type="date" name="date" defaultValue={businessDate} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
        <button type="submit" className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white">
          조회
        </button>
      </form>

      <div className="overflow-x-auto rounded-lg border border-zinc-200 bg-white">
        <div className="min-w-[900px]">
          <div className="flex border-b border-zinc-200 pl-28 text-xs text-zinc-400">
            {hourMarks.map((t) => (
              <div
                key={t}
                style={{ width: `${(60 / totalMinutes) * 100}%` }}
                className="shrink-0 border-l border-zinc-100 py-1 pl-1"
              >
                {t}
              </div>
            ))}
          </div>

          {tables.length === 0 && <p className="p-4 text-sm text-zinc-400">등록된 테이블이 없습니다.</p>}

          {tables.map((table) => {
            const tableReservations = reservations.filter((r) => r.tables.some((rt) => rt.tableId === table.id));
            return (
              <div key={table.id} className="flex items-center border-b border-zinc-100">
                <div className="w-28 shrink-0 px-2 py-3 text-sm font-medium">
                  {table.name}
                  <div className="text-xs text-zinc-400">{table.capacity}석</div>
                </div>
                <div className="relative h-12 flex-1">
                  {tableReservations.map((r) => {
                    const startOffset = Math.max(0, (r.startAt.getTime() - openAt.getTime()) / 60000);
                    const duration = (r.endAt.getTime() - r.startAt.getTime()) / 60000;
                    const leftPct = (startOffset / totalMinutes) * 100;
                    const widthPct = (duration / totalMinutes) * 100;
                    const bufferWidthPct = (table.bufferMinutes / totalMinutes) * 100;
                    return (
                      <div key={r.id}>
                        <Link
                          href={`/admin/reservations/${r.id}`}
                          className={`absolute top-1 flex h-10 items-center overflow-hidden rounded px-1 text-[11px] text-white ${STATUS_COLOR[r.status] ?? "bg-zinc-400"}`}
                          style={{ left: `${leftPct}%`, width: `${widthPct}%` }}
                          title={`${r.customerName} · ${r.partySize}명`}
                        >
                          {r.customerName} ({r.partySize})
                        </Link>
                        <div
                          className="absolute top-1 h-10 rounded bg-zinc-200/70"
                          style={{ left: `${leftPct + widthPct}%`, width: `${bufferWidthPct}%` }}
                          title="청소 시간(버퍼)"
                        />
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="mt-4 flex flex-wrap gap-4 text-xs text-zinc-500">
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-amber-400" />입금대기
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-emerald-500" />확정
        </span>
        <span className="flex items-center gap-1">
          <span className="h-3 w-3 rounded bg-zinc-200" />청소(버퍼)
        </span>
      </div>
    </div>
  );
}
