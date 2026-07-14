import Link from "next/link";

export default function Home() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-zinc-950 px-6 py-16 text-zinc-50">
      <div className="w-full max-w-sm text-center">
        <p className="text-sm tracking-widest text-amber-400">단체 예약</p>
        <h1 className="mt-2 text-4xl font-bold tracking-tight">아리랑</h1>
        <p className="mt-4 text-zinc-400">
          80석 · 16테이블 · 저녁 6시 ~ 새벽 4시
          <br />
          테이블당 예약금 20,000원
        </p>

        <div className="mt-10 flex flex-col gap-3">
          <Link
            href="/reserve"
            className="rounded-xl bg-amber-500 px-6 py-4 text-lg font-semibold text-zinc-950 transition-colors hover:bg-amber-400"
          >
            예약하기
          </Link>
          <Link
            href="/reserve/lookup"
            className="rounded-xl border border-zinc-700 px-6 py-4 text-lg font-medium text-zinc-200 transition-colors hover:bg-zinc-900"
          >
            내 예약 조회 / 취소
          </Link>
        </div>

        <Link href="/admin" className="mt-12 inline-block text-xs text-zinc-600 hover:text-zinc-400">
          관리자
        </Link>
      </div>
    </div>
  );
}
