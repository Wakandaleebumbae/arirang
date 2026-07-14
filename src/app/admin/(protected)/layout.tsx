import Link from "next/link";
import { redirect } from "next/navigation";
import { getCurrentAdmin } from "@/lib/auth";
import LogoutButton from "./logout-button";

const NAV = [
  { href: "/admin/dashboard", label: "대시보드" },
  { href: "/admin/reservations", label: "예약 관리" },
  { href: "/admin/tables", label: "테이블" },
  { href: "/admin/menu", label: "메뉴" },
  { href: "/admin/settings", label: "설정" },
];

export default async function AdminProtectedLayout({ children }: { children: React.ReactNode }) {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-50 text-zinc-900">
      <header className="flex items-center justify-between border-b border-zinc-200 bg-white px-4 py-3">
        <p className="font-bold">아리랑 관리자 ({admin.username})</p>
        <LogoutButton />
      </header>
      <nav className="flex gap-1 overflow-x-auto border-b border-zinc-200 bg-white px-2 py-2 text-sm">
        {NAV.map((item) => (
          <Link key={item.href} href={item.href} className="whitespace-nowrap rounded-full px-3 py-1.5 hover:bg-zinc-100">
            {item.label}
          </Link>
        ))}
      </nav>
      <main className="flex-1 p-4">{children}</main>
    </div>
  );
}
