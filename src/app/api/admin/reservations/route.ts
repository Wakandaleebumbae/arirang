import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";

export async function GET(req: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const businessDate = searchParams.get("businessDate");

  const reservations = await prisma.reservation.findMany({
    where: businessDate ? { businessDate } : undefined,
    include: { tables: { include: { table: true } }, menuOrders: { include: { menuItem: true } } },
    orderBy: { startAt: "asc" },
  });

  return NextResponse.json({ reservations });
}
