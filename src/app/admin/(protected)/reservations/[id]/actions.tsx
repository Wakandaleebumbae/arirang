"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function ReservationActions({
  id,
  status,
  depositStatus,
  memo,
}: {
  id: number;
  status: string;
  depositStatus: string;
  memo: string | null;
}) {
  const router = useRouter();
  const [memoValue, setMemoValue] = useState(memo ?? "");
  const [busy, setBusy] = useState(false);

  async function patch(data: Record<string, unknown>) {
    setBusy(true);
    await fetch(`/api/admin/reservations/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {depositStatus !== "CONFIRMED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ depositStatus: "CONFIRMED", status: "CONFIRMED" })}
            className="rounded-lg bg-emerald-600 px-3 py-2 text-sm text-white disabled:opacity-40"
          >
            입금 확인 처리
          </button>
        )}
        {status !== "CANCELLED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ status: "CANCELLED" })}
            className="rounded-lg border border-red-300 px-3 py-2 text-sm text-red-600 disabled:opacity-40"
          >
            예약 취소
          </button>
        )}
        {status !== "COMPLETED" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ status: "COMPLETED" })}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm disabled:opacity-40"
          >
            이용 완료 처리
          </button>
        )}
        {status !== "NO_SHOW" && (
          <button
            type="button"
            disabled={busy}
            onClick={() => patch({ status: "NO_SHOW" })}
            className="rounded-lg border border-zinc-300 px-3 py-2 text-sm disabled:opacity-40"
          >
            노쇼 처리
          </button>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <span className="text-sm font-medium">메모</span>
        <textarea
          value={memoValue}
          onChange={(e) => setMemoValue(e.target.value)}
          rows={3}
          className="rounded-lg border border-zinc-300 px-3 py-2 text-sm"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => patch({ memo: memoValue })}
          className="w-fit rounded-lg bg-zinc-900 px-3 py-2 text-sm text-white disabled:opacity-40"
        >
          메모 저장
        </button>
      </div>
    </div>
  );
}
