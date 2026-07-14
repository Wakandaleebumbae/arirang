import { addMinutes } from "date-fns";
import { prisma } from "@/lib/prisma";
import type { Prisma, PrismaClient } from "@/generated/prisma/client";

export const PENDING_EXPIRY_MINUTES = 30;

export type AvailabilityResult =
  | { ok: true; tableIds: number[] }
  | { ok: false; reason: "NOT_ENOUGH_TABLES"; availableCapacity: number };

type DbClient = PrismaClient | Prisma.TransactionClient;

/**
 * 요청한 시간대에 partySize를 수용할 수 있는 테이블 조합을 찾는다.
 * 각 테이블은 기존 예약 종료 후 bufferMinutes 동안 재예약이 불가능하다 (버퍼는 양방향으로 적용).
 * 입금 대기(PENDING_DEPOSIT) 상태도 임시 점유로 간주하되, 생성 후 PENDING_EXPIRY_MINUTES가
 * 지나도록 입금 확인이 없으면 만료된 것으로 보고 충돌 계산에서 제외한다.
 *
 * db는 기본 prisma 클라이언트 또는 트랜잭션 클라이언트를 받는다 — 예약 생성 시
 * 조회와 생성을 하나의 트랜잭션으로 묶어 동시 예약으로 인한 중복 배정을 막기 위함이다.
 */
export async function findAvailableTables(params: {
  startAt: Date;
  endAt: Date;
  partySize: number;
  excludeReservationId?: number;
  db?: DbClient;
}): Promise<AvailabilityResult> {
  const { startAt, endAt, partySize, excludeReservationId, db = prisma } = params;

  const tables = await db.table.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
  });

  const pendingCutoff = addMinutes(new Date(), -PENDING_EXPIRY_MINUTES);

  const reservations = await db.reservation.findMany({
    where: {
      ...(excludeReservationId ? { id: { not: excludeReservationId } } : {}),
      OR: [
        { status: "CONFIRMED" },
        { status: "PENDING_DEPOSIT", createdAt: { gte: pendingCutoff } },
      ],
    },
    include: { tables: true },
  });

  const freeTables = tables.filter((table) => {
    const bufferMs = table.bufferMinutes * 60 * 1000;
    const conflicting = reservations.some((r) => {
      if (!r.tables.some((t) => t.tableId === table.id)) return false;
      const existingStart = r.startAt.getTime();
      const existingEnd = r.endAt.getTime();
      const reqStart = startAt.getTime();
      const reqEnd = endAt.getTime();
      return reqStart < existingEnd + bufferMs && existingStart < reqEnd + bufferMs;
    });
    return !conflicting;
  });

  const totalFreeCapacity = freeTables.reduce((sum, t) => sum + t.capacity, 0);
  if (totalFreeCapacity < partySize) {
    return { ok: false, reason: "NOT_ENOUGH_TABLES", availableCapacity: totalFreeCapacity };
  }

  // 테이블 수를 최소화하도록 좌석 수가 큰 테이블부터 채운다.
  const sorted = [...freeTables].sort((a, b) => b.capacity - a.capacity);
  const picked: typeof sorted = [];
  let coveredCapacity = 0;
  for (const t of sorted) {
    if (coveredCapacity >= partySize) break;
    picked.push(t);
    coveredCapacity += t.capacity;
  }

  return { ok: true, tableIds: picked.map((t) => t.id) };
}
