import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { menuUpsertSchema } from "@/lib/validation";

export async function PATCH(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { id } = await context.params;
  const body = await req.json().catch(() => null);
  const parsed = menuUpsertSchema.partial().safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  }

  const item = await prisma.menuItem.update({ where: { id: Number(id) }, data: parsed.data });
  return NextResponse.json({ item });
}

/** 주문 이력이 있는 메뉴는 삭제 대신 품절(비공개) 처리한다. */
export async function DELETE(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const { id } = await context.params;
  const menuItemId = Number(id);

  const usageCount = await prisma.reservationMenuItem.count({ where: { menuItemId } });
  if (usageCount > 0) {
    const item = await prisma.menuItem.update({ where: { id: menuItemId }, data: { isAvailable: false } });
    return NextResponse.json({ item, message: "주문 이력이 있어 삭제 대신 품절 처리했습니다." });
  }

  await prisma.menuItem.delete({ where: { id: menuItemId } });
  return NextResponse.json({ ok: true });
}
