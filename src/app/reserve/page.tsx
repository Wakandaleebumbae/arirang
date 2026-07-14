"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  generateTimeSlots,
  generateDurationOptions,
  formatDuration,
  getCurrentBusinessDate,
} from "@/lib/business";

type MenuItem = { id: number; name: string; price: number; category: string | null };

type AvailabilityState =
  | { status: "idle" }
  | { status: "checking" }
  | { status: "available"; tableCount: number }
  | { status: "unavailable"; message: string };

type DepositInfo = { depositPerTable: number; bankName: string; bankAccount: string; bankHolder: string };

const STEP_LABELS = ["날짜·인원", "메뉴 선택", "예약자 정보", "예약금 안내"];

export default function ReservePage() {
  const router = useRouter();
  const [step, setStep] = useState(0);

  const [businessDate, setBusinessDate] = useState(() => getCurrentBusinessDate());
  const [partySize, setPartySize] = useState(4);
  const [startTime, setStartTime] = useState("18:00");
  const [durationMinutes, setDurationMinutes] = useState(120);
  const [availability, setAvailability] = useState<AvailabilityState>({ status: "idle" });

  const timeSlots = useMemo(() => generateTimeSlots(), []);
  const durationOptions = useMemo(() => generateDurationOptions(), []);
  const todayStr = useMemo(() => getCurrentBusinessDate(), []);

  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [menuQuantities, setMenuQuantities] = useState<Record<number, number>>({});

  const [customerName, setCustomerName] = useState("");
  const [school, setSchool] = useState("");
  const [studentId, setStudentId] = useState("");
  const [phone, setPhone] = useState("");
  const [bankAccount, setBankAccount] = useState("");
  const [agreePrivacy, setAgreePrivacy] = useState(false);

  const [depositInfo, setDepositInfo] = useState<DepositInfo | null>(null);
  const [depositorName, setDepositorName] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/menu")
      .then((r) => r.json())
      .then((data) => setMenuItems(data.items ?? []));
    fetch("/api/deposit-info")
      .then((r) => r.json())
      .then(setDepositInfo);
  }, []);

  function resetAvailability() {
    if (availability.status !== "idle") setAvailability({ status: "idle" });
  }

  async function checkAvailability() {
    setAvailability({ status: "checking" });
    const params = new URLSearchParams({
      businessDate,
      startTime,
      durationMinutes: String(durationMinutes),
      partySize: String(partySize),
    });
    try {
      const res = await fetch(`/api/availability?${params.toString()}`);
      const data = await res.json();
      if (data.available) {
        setAvailability({ status: "available", tableCount: data.tableCount });
      } else {
        setAvailability({ status: "unavailable", message: data.message ?? "예약할 수 없는 시간입니다." });
      }
    } catch {
      setAvailability({ status: "unavailable", message: "가용 좌석 확인 중 오류가 발생했습니다." });
    }
  }

  const estimatedTableCount = availability.status === "available" ? availability.tableCount : Math.ceil(partySize / 5);
  const depositAmount = (depositInfo?.depositPerTable ?? 20000) * estimatedTableCount;

  function toggleMenuQty(id: number, delta: number) {
    setMenuQuantities((prev) => {
      const next = { ...prev };
      const updated = Math.max(0, (next[id] ?? 0) + delta);
      if (updated === 0) delete next[id];
      else next[id] = updated;
      return next;
    });
  }

  const step3Valid =
    customerName.trim().length > 0 &&
    school.trim().length > 0 &&
    studentId.trim().length > 0 &&
    phone.trim().length >= 9 &&
    bankAccount.trim().length > 0 &&
    agreePrivacy;

  async function submitReservation() {
    setSubmitting(true);
    setSubmitError(null);
    try {
      const res = await fetch("/api/reservations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          businessDate,
          startTime,
          durationMinutes,
          partySize,
          customerName,
          school,
          studentId,
          phone,
          bankAccount,
          depositorName,
          agreePrivacy: true,
          menuItems: Object.entries(menuQuantities).map(([menuItemId, quantity]) => ({
            menuItemId: Number(menuItemId),
            quantity,
          })),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSubmitError(data.error ?? "예약에 실패했습니다.");
        setSubmitting(false);
        return;
      }
      router.push(`/reserve/complete?id=${data.reservationId}`);
    } catch {
      setSubmitError("네트워크 오류가 발생했습니다. 다시 시도해주세요.");
      setSubmitting(false);
    }
  }

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white px-5 py-8 text-zinc-900">
      <h1 className="text-xl font-bold">아리랑 단체 예약</h1>

      <ol className="mt-4 flex gap-1 text-xs">
        {STEP_LABELS.map((label, i) => (
          <li
            key={label}
            className={`flex-1 rounded-full px-2 py-1 text-center ${
              i === step ? "bg-amber-500 font-semibold text-zinc-950" : i < step ? "bg-amber-100 text-amber-700" : "bg-zinc-100 text-zinc-400"
            }`}
          >
            {label}
          </li>
        ))}
      </ol>

      <div className="mt-6 flex-1">
        {step === 0 && (
          <div className="flex flex-col gap-4">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">날짜</span>
              <input
                type="date"
                min={todayStr}
                value={businessDate}
                onChange={(e) => {
                  setBusinessDate(e.target.value);
                  resetAvailability();
                }}
                className="rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">인원수</span>
              <input
                type="number"
                min={1}
                max={200}
                value={partySize}
                onChange={(e) => {
                  setPartySize(Number(e.target.value));
                  resetAvailability();
                }}
                className="rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className="flex flex-col gap-1">
                <span className="text-sm font-medium">시작 시간</span>
                <select
                  value={startTime}
                  onChange={(e) => {
                    setStartTime(e.target.value);
                    resetAvailability();
                  }}
                  className="rounded-lg border border-zinc-300 px-3 py-2"
                >
                  {timeSlots.map((t) => (
                    <option key={t} value={t}>
                      {t}
                    </option>
                  ))}
                </select>
              </label>

              <label className="flex flex-col gap-1">
                <span className="text-sm font-medium">이용 시간</span>
                <select
                  value={durationMinutes}
                  onChange={(e) => {
                    setDurationMinutes(Number(e.target.value));
                    resetAvailability();
                  }}
                  className="rounded-lg border border-zinc-300 px-3 py-2"
                >
                  {durationOptions.map((d) => (
                    <option key={d} value={d}>
                      {formatDuration(d)}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <p className="text-xs text-zinc-500">
              영업시간은 저녁 6시부터 새벽 4시까지이며, 한 테이블은 이용 종료 후 30분간 청소를 위해 재예약이 제한됩니다.
            </p>

            <button
              type="button"
              onClick={checkAvailability}
              disabled={availability.status === "checking"}
              className="mt-2 rounded-lg bg-zinc-900 px-4 py-3 font-medium text-white disabled:opacity-50"
            >
              {availability.status === "checking" ? "확인 중..." : "예약 가능 여부 확인"}
            </button>

            {availability.status === "available" && (
              <div className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-700">
                예약 가능합니다. ({availability.tableCount}테이블 배정 예정, 예약금 {(depositInfo?.depositPerTable ?? 20000) * availability.tableCount}원)
              </div>
            )}
            {availability.status === "unavailable" && (
              <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{availability.message}</div>
            )}

            <button
              type="button"
              onClick={() => setStep(1)}
              disabled={availability.status !== "available"}
              className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-40"
            >
              다음
            </button>
          </div>
        )}

        {step === 1 && (
          <div className="flex flex-col gap-3">
            <p className="text-sm text-zinc-500">메뉴는 나중에 매장에서도 변경할 수 있습니다. 지금 정하지 않아도 예약이 가능합니다.</p>
            {menuItems.length === 0 && <p className="text-sm text-zinc-400">등록된 메뉴가 없습니다.</p>}
            {menuItems.map((item) => (
              <div key={item.id} className="flex items-center justify-between rounded-lg border border-zinc-200 px-3 py-2">
                <div>
                  <p className="font-medium">{item.name}</p>
                  {item.price > 0 && <p className="text-xs text-zinc-500">{item.price.toLocaleString()}원</p>}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleMenuQty(item.id, -1)}
                    className="h-8 w-8 rounded-full border border-zinc-300 text-lg"
                  >
                    -
                  </button>
                  <span className="w-6 text-center">{menuQuantities[item.id] ?? 0}</span>
                  <button
                    type="button"
                    onClick={() => toggleMenuQty(item.id, 1)}
                    className="h-8 w-8 rounded-full border border-zinc-300 text-lg"
                  >
                    +
                  </button>
                </div>
              </div>
            ))}

            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => setStep(0)} className="flex-1 rounded-lg border border-zinc-300 px-4 py-3 font-medium">
                이전
              </button>
              <button type="button" onClick={() => setStep(2)} className="flex-1 rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950">
                다음
              </button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="flex flex-col gap-3">
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">예약자 이름</span>
              <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} className="rounded-lg border border-zinc-300 px-3 py-2" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">대학교</span>
              <input value={school} onChange={(e) => setSchool(e.target.value)} className="rounded-lg border border-zinc-300 px-3 py-2" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">학번</span>
              <input value={studentId} onChange={(e) => setStudentId(e.target.value)} className="rounded-lg border border-zinc-300 px-3 py-2" />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">전화번호</span>
              <input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="01012345678"
                className="rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">환불용 계좌번호</span>
              <input
                value={bankAccount}
                onChange={(e) => setBankAccount(e.target.value)}
                placeholder="은행명 계좌번호"
                className="rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>

            <label className="mt-2 flex items-start gap-2 text-sm">
              <input type="checkbox" checked={agreePrivacy} onChange={(e) => setAgreePrivacy(e.target.checked)} className="mt-1" />
              <span>예약 및 예약금 확인을 위해 위 개인정보를 수집·이용하는 것에 동의합니다.</span>
            </label>

            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => setStep(1)} className="flex-1 rounded-lg border border-zinc-300 px-4 py-3 font-medium">
                이전
              </button>
              <button
                type="button"
                onClick={() => setStep(3)}
                disabled={!step3Valid}
                className="flex-1 rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-40"
              >
                다음
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="flex flex-col gap-3">
            <div className="rounded-lg bg-zinc-50 p-4 text-sm">
              <p>예약금은 테이블당 {(depositInfo?.depositPerTable ?? 20000).toLocaleString()}원이며, 이번 예약은 {estimatedTableCount}테이블 기준 총 <b>{depositAmount.toLocaleString()}원</b>입니다.</p>
              <div className="mt-3 rounded-lg border border-zinc-200 bg-white p-3">
                <p>은행: {depositInfo?.bankName || "안내 예정"}</p>
                <p>계좌번호: {depositInfo?.bankAccount || "안내 예정"}</p>
                <p>예금주: {depositInfo?.bankHolder || "안내 예정"}</p>
              </div>
              <p className="mt-2 text-xs text-zinc-500">위 계좌로 예약금을 입금해주세요. 사장님이 입금 확인 후 예약이 최종 확정됩니다.</p>
            </div>

            <label className="flex flex-col gap-1">
              <span className="text-sm font-medium">입금자명</span>
              <input
                value={depositorName}
                onChange={(e) => setDepositorName(e.target.value)}
                placeholder="통장에 표시되는 입금자명"
                className="rounded-lg border border-zinc-300 px-3 py-2"
              />
            </label>

            {submitError && <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{submitError}</div>}

            <div className="mt-4 flex gap-3">
              <button type="button" onClick={() => setStep(2)} className="flex-1 rounded-lg border border-zinc-300 px-4 py-3 font-medium">
                이전
              </button>
              <button
                type="button"
                onClick={submitReservation}
                disabled={submitting || depositorName.trim().length === 0}
                className="flex-1 rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-40"
              >
                {submitting ? "예약 접수 중..." : "예약 신청 완료"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
