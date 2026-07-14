import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { lookupQuerySchema } from "@/lib/validation";

export async function POST(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const reservationId = Number(id);
  if (!Number.isFinite(reservationId)) {
    return NextResponse.json({ error: "잘못된 예약번호입니다." }, { status: 400 });
  }

  const body = await req.json().catch(() => null);
  const parsed = lookupQuerySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "본인 확인을 위해 전화번호와 이름을 입력해주세요." }, { status: 400 });
  }

  const reservation = await prisma.reservation.findUnique({ where: { id: reservationId } });
  if (
    !reservation ||
    reservation.phone !== parsed.data.phone ||
    reservation.customerName !== parsed.data.customerName
  ) {
    return NextResponse.json({ error: "예약 정보를 확인할 수 없습니다." }, { status: 404 });
  }

  if (reservation.status === "CANCELLED" || reservation.status === "COMPLETED") {
    return NextResponse.json({ error: "이미 종료되었거나 취소된 예약입니다." }, { status: 400 });
  }

  const updated = await prisma.reservation.update({
    where: { id: reservationId },
    data: { status: "CANCELLED" },
  });

  return NextResponse.json({ reservation: updated });
}
