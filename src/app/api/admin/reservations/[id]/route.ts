import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { reservationUpdateSchema } from "@/lib/validation";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { id } = await context.params;
  const reservation = await prisma.reservation.findUnique({
    where: { id: Number(id) },
    include: { tables: { include: { table: true } }, menuOrders: { include: { menuItem: true } } },
  });
  if (!reservation) return NextResponse.json({ error: "예약을 찾을 수 없습니다." }, { status: 404 });
  return NextResponse.json({ reservation });
}

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = reservationUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const reservation = await prisma.reservation.update({
    where: { id: Number(id) },
    data: parsed.data,
  });

  return NextResponse.json({ reservation });
}
