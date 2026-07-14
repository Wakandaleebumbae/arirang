"use client";

import { useEffect, useState } from "react";

type MenuItem = {
  id: number;
  name: string;
  price: number;
  category: string | null;
  isAvailable: boolean;
  sortOrder: number;
};

export default function AdminMenuPage() {
  const [items, setItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [newItem, setNewItem] = useState({ name: "", price: 0, category: "" });

  async function load() {
    setLoading(true);
    const res = await fetch("/api/admin/menu");
    const data = await res.json();
    setItems(data.items ?? []);
    setLoading(false);
  }

  useEffect(() => {
    load();
  }, []);

  async function updateItem(id: number, patch: Partial<MenuItem>) {
    await fetch(`/api/admin/menu/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    load();
  }

  async function removeItem(id: number) {
    if (!confirm("이 메뉴를 삭제(또는 품절 처리)하시겠습니까?")) return;
    await fetch(`/api/admin/menu/${id}`, { method: "DELETE" });
    load();
  }

  async function addItem() {
    if (!newItem.name.trim()) return;
    await fetch("/api/admin/menu", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...newItem, category: newItem.category || null, sortOrder: items.length }),
    });
    setNewItem({ name: "", price: 0, category: "" });
    load();
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-lg font-bold">메뉴 관리</h1>

      {loading ? (
        <p className="mt-4 text-sm text-zinc-400">불러오는 중...</p>
      ) : (
        <div className="mt-4 flex flex-col gap-2">
          {items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-zinc-200 bg-white p-3 text-sm">
              <input
                defaultValue={item.name}
                onBlur={(e) => e.target.value !== item.name && updateItem(item.id, { name: e.target.value })}
                className="w-40 rounded border border-zinc-300 px-2 py-1"
              />
              <label className="flex items-center gap-1">
                가격
                <input
                  type="number"
                  defaultValue={item.price}
                  onBlur={(e) => Number(e.target.value) !== item.price && updateItem(item.id, { price: Number(e.target.value) })}
                  className="w-24 rounded border border-zinc-300 px-2 py-1"
                />
              </label>
              <input
                defaultValue={item.category ?? ""}
                placeholder="카테고리"
                onBlur={(e) => e.target.value !== (item.category ?? "") && updateItem(item.id, { category: e.target.value || null })}
                className="w-24 rounded border border-zinc-300 px-2 py-1"
              />
              <label className="flex items-center gap-1">
                <input
                  type="checkbox"
                  checked={item.isAvailable}
                  onChange={(e) => updateItem(item.id, { isAvailable: e.target.checked })}
                />
                판매중
              </label>
              <button type="button" onClick={() => removeItem(item.id)} className="ml-auto rounded border border-red-300 px-2 py-1 text-red-600">
                삭제
              </button>
            </div>
          ))}
          {items.length === 0 && <p className="text-sm text-zinc-400">등록된 메뉴가 없습니다.</p>}
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-end gap-2 rounded-lg border border-dashed border-zinc-300 p-3">
        <label className="flex flex-col text-xs">
          메뉴명
          <input
            value={newItem.name}
            onChange={(e) => setNewItem((s) => ({ ...s, name: e.target.value }))}
            className="w-40 rounded border border-zinc-300 px-2 py-1 text-sm"
          />
        </label>
        <label className="flex flex-col text-xs">
          가격
          <input
            type="number"
            value={newItem.price}
            onChange={(e) => setNewItem((s) => ({ ...s, price: Number(e.target.value) }))}
            className="w-24 rounded border border-zinc-300 px-2 py-1 text-sm"
          />
        </label>
        <label className="flex flex-col text-xs">
          카테고리
          <input
            value={newItem.category}
            onChange={(e) => setNewItem((s) => ({ ...s, category: e.target.value }))}
            className="w-24 rounded border border-zinc-300 px-2 py-1 text-sm"
          />
        </label>
        <button type="button" onClick={addItem} className="rounded-lg bg-amber-500 px-3 py-2 text-sm font-semibold text-zinc-950">
          메뉴 추가
        </button>
      </div>
    </div>
  );
}
