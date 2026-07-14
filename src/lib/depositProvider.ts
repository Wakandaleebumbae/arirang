import { prisma } from "@/lib/prisma";

export interface DepositInstruction {
  provider: "MANUAL_BANK_TRANSFER";
  bankName: string;
  bankAccount: string;
  bankHolder: string;
  amount: number;
}

export interface DepositProvider {
  getInstructions(amount: number): Promise<DepositInstruction>;
}

/**
 * 1차 버전: 계좌이체 후 관리자가 수동으로 입금을 확인하는 방식.
 * 추후 PG(포트원 등) 연동 시 이 인터페이스를 구현하는 새 Provider를 추가하고
 * 아래 depositProvider export만 교체하면 나머지 화면/로직은 변경할 필요가 없다.
 */
export class ManualBankTransferProvider implements DepositProvider {
  async getInstructions(amount: number): Promise<DepositInstruction> {
    const settings = await prisma.settings.findFirst();
    return {
      provider: "MANUAL_BANK_TRANSFER",
      bankName: settings?.bankName ?? "",
      bankAccount: settings?.bankAccount ?? "",
      bankHolder: settings?.bankHolder ?? "",
      amount,
    };
  }
}

export const depositProvider: DepositProvider = new ManualBankTransferProvider();
