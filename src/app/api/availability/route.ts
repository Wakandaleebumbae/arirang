import { addMinutes } from "date-fns";
import { NextRequest, NextResponse } from "next/server";
import { getBusinessWindow, isWithinBusinessWindow, timeStrToStartAt } from "@/lib/business";
import { findAvailableTables } from "@/lib/availability";
import { availabilityQuerySchema } from "@/lib/validation";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const parsed = availabilityQuerySchema.safeParse({
    businessDate: searchParams.get("businessDate"),
    startTime: searchParams.get("startTime"),
    durationMinutes: searchParams.get("durationMinutes"),
    partySize: searchParams.get("partySize"),
  });

  if (!parsed.success) {
    return NextResponse.json({ error: "잘못된 요청입니다." }, { status: 400 });
  }

  const { businessDate, startTime, durationMinutes, partySize } = parsed.data;
  const startAt = timeStrToStartAt(businessDate, startTime);
  const endAt = addMinutes(startAt, durationMinutes);

  if (!isWithinBusinessWindow(businessDate, startAt, endAt)) {
    const { closeAt } = getBusinessWindow(businessDate);
    return NextResponse.json({
      available: false,
      reason: "OUT_OF_HOURS",
      message: `영업시간(18:00 ~ 익일 04:00) 내에서만 예약할 수 있습니다. (마감: ${closeAt.toLocaleString("ko-KR")})`,
    });
  }

  if (startAt.getTime() < Date.now()) {
    return NextResponse.json({ available: false, reason: "PAST_TIME", message: "지난 시간은 예약할 수 없습니다." });
  }

  const result = await findAvailableTables({ startAt, endAt, partySize });

  if (!result.ok) {
    return NextResponse.json({
      available: false,
      reason: result.reason,
      availableCapacity: result.availableCapacity,
      message: `해당 시간대에는 최대 ${result.availableCapacity}명까지만 예약 가능합니다.`,
    });
  }

  return NextResponse.json({ available: true, tableCount: result.tableIds.length });
}
