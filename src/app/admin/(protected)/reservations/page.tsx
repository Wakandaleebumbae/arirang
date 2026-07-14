import Link from "next/link";
import { prisma } from "@/lib/prisma";
import type { Prisma } from "@/generated/prisma/client";

const STATUS_LABEL: Record<string, string> = {
  PENDING_DEPOSIT: "입금대기",
  CONFIRMED: "확정",
  CANCELLED: "취소",
  COMPLETED: "완료",
  NO_SHOW: "노쇼",
};

const STATUS_BADGE: Record<string, string> = {
  PENDING_DEPOSIT: "bg-amber-100 text-amber-700",
  CONFIRMED: "bg-emerald-100 text-emerald-700",
  CANCELLED: "bg-zinc-100 text-zinc-500",
  COMPLETED: "bg-zinc-100 text-zinc-500",
  NO_SHOW: "bg-red-100 text-red-600",
};

export default async function AdminReservationsPage({
  searchParams,
}: {
  searchParams: Promise<{ date?: string; status?: string }>;
}) {
  const { date, status } = await searchParams;

  const where: Prisma.ReservationWhereInput = {};
  if (date) where.businessDate = date;
  if (status) where.status = status as Prisma.ReservationWhereInput["status"];

  const reservations = await prisma.reservation.findMany({
    where,
    include: { tables: { include: { table: true } } },
    orderBy: { startAt: "desc" },
    take: 200,
  });

  return (
    <div>
      <form className="mb-4 flex flex-wrap gap-2">
        <input type="date" name="date" defaultValue={date} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm" />
        <select name="status" defaultValue={status ?? ""} className="rounded-lg border border-zinc-300 px-3 py-2 text-sm">
          <option value="">전체 상태</option>
          {Object.entries(STATUS_LABEL).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
        <button type="submit" className="rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white">
          필터
        </button>
      </form>

      <div className="flex flex-col gap-2">
        {reservations.map((r) => (
          <Link
            key={r.id}
            href={`/admin/reservations/${r.id}`}
            className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white p-3 text-sm hover:bg-zinc-50"
          >
            <div>
              <p className="font-medium">
                {r.customerName} · {r.partySize}명 · {r.tables.map((t) => t.table.name).join(", ")}
              </p>
              <p className="text-xs text-zinc-500">{r.startAt.toLocaleString("ko-KR")}</p>
            </div>
            <span className={`shrink-0 rounded-full px-2 py-1 text-xs ${STATUS_BADGE[r.status] ?? "bg-zinc-100 text-zinc-500"}`}>
              {STATUS_LABEL[r.status] ?? r.status}
            </span>
          </Link>
        ))}
        {reservations.length === 0 && <p className="text-sm text-zinc-400">예약이 없습니다.</p>}
      </div>
    </div>
  );
}
