"use client";

import { useEffect, useState } from "react";

type Table = {
  id: number;
  name: string;
  capacity: number;
  bufferMinutes: number;
  isActive: boolean;
  sortOrder: number;
};

export default function AdminTablesPage() {
  const [tables, setTables] = useState<Table[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTable, setNewTable] = useState({ name: "", capacity: 5, bufferMinutes: 30 });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/tables");
    const data = await res.json();
    setTables(data.tables ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateTable(id: number, patch: Partial<Table>) {
    await fetch(`/api/admin/tables/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    load();
  }

  async function removeTable(id: number) {
    if (!confirm("이 테이블을 삭제(또는 비활성화)하시겠습니까?")) return;
    await fetch(`/api/admin/tables/${id}`, { method: "DELETE" });
    load();
  }

  async function addTable() {
    if (!newTable.name.trim()) return;
    await fetch("/api/admin/tables", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newTable, sortOrder: tables.length }),
    });
    setNewTable({ name: "", capacity: 5, bufferMinutes: 30 });
    load();
  }

  const totalSeats = tables.filter((t) => t.isActive).reduce((sum, t) => sum + t.capacity, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-lg font-bold">테이블 관리</h1>
      <p className="mt-1 text-sm text-zinc-500">
        활성 테이블 {tables.filter((t) => t.isActive).length}개 · 총 {totalSeats}석
      </p>

      {loading ? (
        <p className="mt-4 text-sm text-zinc-400">불러오는 중...</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          {tables.map((table) => (
            <div key={table.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-sm">
              <input
                defaultValue={table.name}
                onBlur={(e) => e.target.value !== table.name && updateTable(table.id, { name: e.target.value })}
                className="w-32 rounded border border-zinc-300 px-2 py-1"
              />
              <label className="flex items-center gap-1">
                좌석
                <input
                  type="number"
                  defaultValue={table.capacity}
                  onBlur={(e) => Number(e.target.value) !== table.capacity && updateTable(table.id, { capacity: Number(e.target.value) })}
                  className="w-16 rounded border border-zinc-300 px-2 py-1"
                />
              </label>
              <label className="flex items-center gap-1">
                버퍼(분)
                <input
                  type="number"
                  step={5}
                  defaultValue={table.bufferMinutes}
                  onBlur={(e) => Number(e.target.value) !== table.bufferMinutes && updateTable(table.id, { bufferMinutes: Number(e.target.value) })}
                  className="w-16 rounded border border-zinc-300 px-2 py-1"
                />
              </label>
              <label className="flex items-center gap-1">
                <input type="checkbox" checked={table.isActive} onChange={(e) => updateTable(table.id, { isActive: e.target.checked })} />
                사용중
              </label>
              <button type="button" onClick={() => removeTable(table.id)} className="ml-auto rounded border border-red-300 px-2 py-1 text-red-600">
                삭제
              </button>
            </div>
          ))}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-end gap-2 rounded-lg border border-dashed border-zinc-300 p-3">
        <label className="flex flex-col text-xs">
          이름
          <input
            value={newTable.name}
            onChange={(e) => setNewTable((s) => ({ ...s, name: e.target.value }))}
            placeholder="17번 테이블"
            className="w-32 rounded border border-zinc-300 px-2 py-1 text-sm"
          />
        </label>
        <label className="flex flex-col text-xs">
          좌석수
          <input
            type="number"
            value={newTable.capacity}
            onChange={(e) => setNewTable((s) => ({ ...s, capacity: Number(e.target.value) }))}
            className="w-20 rounded border border-zinc-300 px-2 py-1 text-sm"
          />
        </label>
        <label className="flex flex-col text-xs">
          버퍼(분)
          <input
            type="number"
            value={newTable.bufferMinutes}
            onChange={(e) => setNewTable((s) => ({ ...s, bufferMinutes: Number(e.target.value) }))}
            className="w-20 rounded border border-zinc-300 px-2 py-1 text-sm"
          />
        </label>
        <button type="button" onClick={addTable} className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-zinc-950">
          테이블 추가
        </button>
      </div>
    </div>
  );
}
