import { addMinutes } from "date-fns";
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { findAvailableTables } from "@/lib/availability";
import { depositProvider } from "@/lib/depositProvider";
import { isWithinBusinessWindow, timeStrToStartAt } from "@/lib/business";
import { lookupQuerySchema, reservationCreateSchema } from "@/lib/validation";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const parsed = reservationCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값을 확인해주세요.", details: parsed.error.flatten() }, { status: 400 });
  }
  const data = parsed.data;

  const startAt = timeStrToStartAt(data.businessDate, data.startTime);
  const endAt = addMinutes(startAt, data.durationMinutes);

  if (!isWithinBusinessWindow(data.businessDate, startAt, endAt) || startAt.getTime() < Date.now()) {
    return NextResponse.json({ error: "예약 가능한 시간이 아닙니다." }, { status: 400 });
  }

  if (data.menuItems?.length) {
    const menuIds = data.menuItems.map((m) => m.menuItemId);
    const validCount = await prisma.menuItem.count({ where: { id: { in: menuIds }, isAvailable: true } });
    if (validCount !== new Set(menuIds).size) {
      return NextResponse.json({ error: "선택한 메뉴 중 판매하지 않는 항목이 있습니다." }, { status: 400 });
    }
  }

  try {
    const result = await prisma.$transaction(async (tx) => {
      const availability = await findAvailableTables({ startAt, endAt, partySize: data.partySize, db: tx });
      if (!availability.ok) {
        throw new Error("NOT_ENOUGH_TABLES");
      }

      const settings = await tx.settings.findFirst();
      const depositPerTable = settings?.depositPerTable ?? 20000;
      const depositAmount = depositPerTable * availability.tableIds.length;

      const reservation = await tx.reservation.create({
        data: {
          businessDate: data.businessDate,
          startAt,
          endAt,
          partySize: data.partySize,
          customerName: data.customerName,
          school: data.school,
          studentId: data.studentId,
          phone: data.phone,
          bankAccount: data.bankAccount,
          depositorName: data.depositorName,
          depositAmount,
          tables: { create: availability.tableIds.map((tableId) => ({ tableId })) },
          menuOrders: data.menuItems?.length
            ? { create: data.menuItems.map((m) => ({ menuItemId: m.menuItemId, quantity: m.quantity })) }
            : undefined,
        },
      });

      return { reservation, depositAmount, tableCount: availability.tableIds.length };
    });

    const instructions = await depositProvider.getInstructions(result.depositAmount);

    return NextResponse.json({
      reservationId: result.reservation.id,
      depositAmount: result.depositAmount,
      tableCount: result.tableCount,
      instructions,
    });
  } catch (e) {
    if (e instanceof Error && e.message === "NOT_ENOUGH_TABLES") {
      return NextResponse.json({ error: "선택한 시간에 예약 가능한 좌석이 부족합니다. 다른 시간을 선택해주세요." }, { status: 409 });
    }
    throw e;
  }
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = lookupQuerySchema.safeParse({
    phone: searchParams.get("phone"),
    customerName: searchParams.get("customerName"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "전화번호와 이름을 정확히 입력해주세요." }, { status: 400 });
  }

  const reservations = await prisma.reservation.findMany({
    where: { phone: parsed.data.phone, customerName: parsed.data.customerName },
    include: { tables: { include: { table: true } }, menuOrders: { include: { menuItem: true } } },
    orderBy: { startAt: "desc" },
  });

  return NextResponse.json({ reservations });
}
