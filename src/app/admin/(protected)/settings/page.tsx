"use client";

import { useEffect, useState } from "react";

type Settings = {
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  depositPerTable: number;
};

export default function AdminSettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((data) => setSettings(data.settings));
  }, []);

  async function save() {
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    await fetch("/api/admin/settings", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(settings),
    });
    setSaving(false);
    setSaved(true);
  }

  if (!settings) return <p className="text-sm text-zinc-400">불러오는 중...</p>;

  return (
    <div className="mx-auto max-w-md">
      <h1 className="text-lg font-bold">예약금 계좌 설정</h1>
      <p className="mt-1 text-sm text-zinc-500">고객 예약 화면에 노출되는 입금 계좌 정보입니다.</p>

      <div className="mt-4 flex flex-col gap-3">
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">은행명</span>
          <input
            value={settings.bankName}
            onChange={(e) => setSettings({ ...settings, bankName: e.target.value })}
            className="rounded-lg border border-zinc-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">계좌번호</span>
          <input
            value={settings.bankAccount}
            onChange={(e) => setSettings({ ...settings, bankAccount: e.target.value })}
            className="rounded-lg border border-zinc-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">예금주</span>
          <input
            value={settings.bankHolder}
            onChange={(e) => setSettings({ ...settings, bankHolder: e.target.value })}
            className="rounded-lg border border-zinc-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1">
          <span className="text-sm font-medium">테이블당 예약금(원)</span>
          <input
            type="number"
            value={settings.depositPerTable}
            onChange={(e) => setSettings({ ...settings, depositPerTable: Number(e.target.value) })}
            className="rounded-lg border border-zinc-300 px-3 py-2"
          />
        </label>

        <button
          type="button"
          onClick={save}
          disabled={saving}
          className="rounded-lg bg-amber-500 px-4 py-3 font-semibold text-zinc-950 disabled:opacity-40"
        >
          {saving ? "저장 중..." : "저장"}
        </button>
        {saved && <p className="text-sm text-emerald-600">저장되었습니다.</p>}
      </div>
    </div>
  );
}
