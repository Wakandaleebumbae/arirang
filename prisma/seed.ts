import { PrismaLibSql } from "@prisma/adapter-libsql";
import { PrismaClient } from "../src/generated/prisma/client";
import bcrypt from "bcryptjs";

const adapter = new PrismaLibSql({
  url: process.env.DATABASE_URL || "file:./dev.db",
  authToken: process.env.DATABASE_AUTH_TOKEN,
});
const prisma = new PrismaClient({ adapter });

async function main() {
  const existingTables = await prisma.table.count();
  if (existingTables === 0) {
    await prisma.table.createMany({
      data: Array.from({ length: 16 }, (_, i) => ({
        name: `${i + 1}번 테이블`,
        capacity: 5,
        bufferMinutes: 30,
        sortOrder: i,
      })),
    });
    console.log("테이블 16개 생성 완료 (5석 x 16 = 80석)");
  }

  const existingMenu = await prisma.menuItem.count();
  if (existingMenu === 0) {
    await prisma.menuItem.createMany({
      data: [{ name: "메뉴 준비중 (관리자 화면에서 등록해주세요)", price: 0, category: "안내", sortOrder: 0 }],
    });
    console.log("메뉴 플레이스홀더 생성 완료");
  }

  const existingSettings = await prisma.settings.count();
  if (existingSettings === 0) {
    await prisma.settings.create({
      data: {
        bankName: "은행명을 입력해주세요",
        bankAccount: "계좌번호를 입력해주세요",
        bankHolder: "예금주명을 입력해주세요",
        depositPerTable: 20000,
      },
    });
    console.log("기본 설정(예약금 계좌 정보) 생성 완료 - 관리자 화면 > 설정에서 실제 계좌로 수정하세요");
  }

  const existingAdmin = await prisma.adminUser.findUnique({ where: { username: "admin" } });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash("arirang1234", 10);
    await prisma.adminUser.create({
      data: { username: "admin", passwordHash, role: "OWNER" },
    });
    console.log("기본 관리자 계정 생성: admin / arirang1234  (로그인 후 반드시 비밀번호를 변경하세요)");
  }
}

main()
  .then(() => prisma.$disconnect())
  .catch(async (e) => {
    console.error(e);
    await prisma.$disconnect();
    process.exit(1);
  });
