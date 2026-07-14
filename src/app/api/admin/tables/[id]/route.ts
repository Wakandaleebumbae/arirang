import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { tableUpsertSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = tableUpsertSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  }

  const table = await prisma.table.update({ where: { id: Number(id) }, data: parsed.data });
  return NextResponse.json({ table });
}

/** 실제 예약 이력이 걸려있는 테이블은 삭제 대신 비활성화 처리한다. */
export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { id } = await context.params;
  const tableId = Number(id);

  const usageCount = await prisma.reservationTable.count({ where: { tableId } });
  if (usageCount > 0) {
    const table = await prisma.table.update({ where: { id: tableId }, data: { isActive: false } });
    return NextResponse.json({ table, message: "예약 이력이 있어 삭제 대신 비활성화 처리했습니다." });
  }

  await prisma.table.delete({ where: { id: tableId } });
  return NextResponse.json({ ok: true });
}
