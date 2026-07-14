"use client";

import { useState } from "react";

type Reservation = {
  id: number;
  startAt: string;
  endAt: string;
  partySize: number;
  status: string;
  depositStatus: string;
  depositAmount: number;
  tables: { table: { name: string } }[];
};

const STATUS_LABEL: Record<string, string> = {
  PENDING_DEPOSIT: "입금 확인 대기",
  CONFIRMED: "예약 확정",
  CANCELLED: "취소됨",
  COMPLETED: "이용 완료",
  NO_SHOW: "노쇼",
};

export default function ReserveLookupPage() {
  const [customerName, setCustomerName] = useState("");
  const [phone, setPhone] = useState("");
  const [reservations, setReservations] = useState<Reservation[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function search() {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ customerName, phone });
      const res = await fetch(`/api/reservations?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) {
        setError(data.error ?? "조회에 실패했습니다.");
        setReservations(null);
      } else {
        setReservations(data.reservations);
      }
    } catch {
      setError("네트워크 오류가 발생했습니다.");
    } finally {
      setLoading(false);
    }
  }

  async function cancelReservation(id: number) {
    if (!confirm("정말 예약을 취소하시겠습니까?")) return;
    const res = await fetch(`/api/reservations/${id}/cancel`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ customerName, phone }),
    });
    const data = await res.json();
    if (!res.ok) {
      alert(data.error ?? "취소에 실패했습니다.");
      return;
    }
    search();
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white px-5 py-8 text-zinc-900">
      <h1 className="text-xl font-bold">내 예약 조회</h1>

      <div className="mt-6 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">예약자 이름</span>
          <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="rounded-lg border border-zinc-300 px-3 py-2" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">전화번호</span>
          <input value={phone} onChange={(e) => setPhone(e.target.value)} className="rounded-lg border border-zinc-300 px-3 py-2" />
        </label>
        <button
          type="button"
          onClick={search}
          disabled={loading || !customerName || !phone}
          className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-40"
        >
          {loading ? "조회 중..." : "조회하기"}
        </button>
        {error && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      </div>

      <div className="mt-6 flex flex-col gap-3">
        {reservations?.length === 0 && <p className="text-sm text-zinc-500">조회된 예약이 없습니다.</p>}
        {reservations?.map((r) => (
          <div key={r.id} className="rounded-lg border border-zinc-200 p-4 text-sm">
            <p className="font-medium">예약번호 {r.id}</p>
            <p>{new Date(r.startAt).toLocaleString("ko-KR")}</p>
            <p>인원: {r.partySize}명 / 테이블: {r.tables.map((t) => t.table.name).join(", ")}</p>
            <p>상태: {STATUS_LABEL[r.status] ?? r.status}</p>
            <p>예약금: {r.depositAmount.toLocaleString()}원 ({r.depositStatus === "CONFIRMED" ? "입금 확인됨" : "입금 대기"})</p>
            {(r.status === "PENDING_DEPOSIT" || r.status === "CONFIRMED") && (
              <button
                type="button"
                onClick={() => cancelReservation(r.id)}
                className="mt-2 rounded-lg border border-red-300 px-3 py-2 text-red-600"
              >
                예약 취소
              </button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
