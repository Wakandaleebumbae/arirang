import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentAdmin } from "@/lib/auth";
import { tableUpsertSchema } from "@/lib/validation";

export async function GET() {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const tables = await prisma.table.findMany({ orderBy: { sortOrder: "asc" } });
  return NextResponse.json({ tables });
}

export async function POST(req: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "로그인이 필요합니다." }, { status: 401 });

  const body = await req.json().catch(() => null);
  const parsed = tableUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "입력값을 확인해주세요." }, { status: 400 });
  }

  const table = await prisma.table.create({ data: parsed.data });
  return NextResponse.json({ table });
}
