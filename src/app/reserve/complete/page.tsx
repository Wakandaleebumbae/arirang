import Link from "next/link";
import { prisma } from "@/lib/prisma";

export default async function ReserveCompletePage({
  searchParams,
}: {
  searchParams: Promise<{ id?: string }>;
}) {
  const { id } = await searchParams;
  const reservationId = Number(id);
  const reservation = Number.isFinite(reservationId)
    ? await prisma.reservation.findUnique({
        where: { id: reservationId },
        include: { tables: { include: { table: true } } },
      })
    : null;

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col items-center justify-center bg-white px-5 py-8 text-center text-zinc-900">
      <div className="mb-4 text-4xl">✅</div>
      <h1 className="text-xl font-bold">예약 신청이 접수되었습니다</h1>

      {reservation ? (
        <div className="mt-6 w-full rounded-lg bg-zinc-50 p-4 text-left text-sm">
          <p>예약번호: <b>{reservation.id}</b></p>
          <p>일시: {reservation.startAt.toLocaleString("ko-KR")}</p>
          <p>인원: {reservation.partySize}명</p>
          <p>배정 테이블: {reservation.tables.map((t) => t.table.name).join(", ")}</p>
          <p>예약금: {reservation.depositAmount.toLocaleString()}원</p>
          <p className="mt-2 text-amber-700">입금 확인 전까지는 예약이 최종 확정되지 않습니다. 사장님이 입금을 확인하면 예약이 확정됩니다.</p>
        </div>
      ) : (
        <p className="mt-6 text-sm text-zinc-500">예약 정보를 불러올 수 없습니다.</p>
      )}

      <div className="mt-8 flex w-full flex-col gap-3">
        <Link href="/reserve/lookup" className="rounded-lg border border-zinc-300 px-4 py-3 font-medium">
          내 예약 조회하기
        </Link>
        <Link href="/" className="rounded-lg bg-zinc-900 px-4 py-3 font-medium text-white">
          홈으로
        </Link>
      </div>
    </div>
  );
}
