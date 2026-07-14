import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import ReservationActions from "./actions";

const STATUS_LABEL: Record<string, string> = {
  PENDING_DEPOSIT: "입금대기",
  CONFIRMED: "확정",
  CANCELLED: "취소",
  COMPLETED: "완료",
  NO_SHOW: "노쇼",
};

export default async function AdminReservationDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const reservation = await prisma.reservation.findUnique({
    where: { id: Number(id) },
    include: { tables: { include: { table: true } }, menuOrders: { include: { menuItem: true } } },
  });
  if (!reservation) notFound();

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-lg font-bold">예약 상세 #{reservation.id}</h1>

      <div className="mt-4 flex flex-col gap-1 rounded-lg border border-zinc-200 bg-white p-4 text-sm">
        <p>
          예약자: <b>{reservation.customerName}</b> ({reservation.school} {reservation.studentId})
        </p>
        <p>전화번호: {reservation.phone}</p>
        <p>환불 계좌: {reservation.bankAccount}</p>
        <p>입금자명: {reservation.depositorName}</p>
        <p>
          일시: {reservation.startAt.toLocaleString("ko-KR")} ~ {reservation.endAt.toLocaleString("ko-KR")}
        </p>
        <p>인원: {reservation.partySize}명</p>
        <p>테이블: {reservation.tables.map((t) => t.table.name).join(", ")}</p>
        <p>
          예약금: {reservation.depositAmount.toLocaleString()}원 (
          {reservation.depositStatus === "CONFIRMED" ? "입금 확인됨" : "입금 대기"})
        </p>
        <p>상태: {STATUS_LABEL[reservation.status] ?? reservation.status}</p>
        {reservation.menuOrders.length > 0 && (
          <div className="mt-2">
            <p className="font-medium">메뉴</p>
            <ul className="list-disc pl-4">
              {reservation.menuOrders.map((m) => (
                <li key={m.id}>
                  {m.menuItem.name} x {m.quantity}
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <div className="mt-4">
        <ReservationActions
          id={reservation.id}
          status={reservation.status}
          depositStatus={reservation.depositStatus}
          memo={reservation.memo}
        />
      </div>
    </div>
  );
}
