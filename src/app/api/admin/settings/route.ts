import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { settingsUpdateSchema } from "@/lib/validation";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const settings = await prisma.settings.findFirst();
  return NextResponse.json({ settings });
}

export async function PATCH(req: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = settingsUpdateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  }

  const existing = await prisma.settings.findFirst();
  const settings = existing
    ? await prisma.settings.update({ where: { id: existing.id }, data: parsed.data })
    : await prisma.settings.create({ data: parsed.data });

  return NextResponse.json({ settings });
}
