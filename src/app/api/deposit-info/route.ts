import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const settings = await prisma.settings.findFirst();
  return NextResponse.json({
    depositPerTable: settings?.depositPerTable ?? 20000,
    bankName: settings?.bankName ?? "",
    bankAccount: settings?.bankAccount ?? "",
    bankHolder: settings?.bankHolder ?? "",
  });
}
