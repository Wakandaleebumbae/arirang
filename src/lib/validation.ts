import { z } from "zod";

export const reservationCreateSchema = z.object({
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "날짜 형식이 올바르지 않습니다"),
  startTime: z.string().regex(/^\d{2}:\d{2}$/, "시간 형식이 올바르지 않습니다"),
  durationMinutes: z.number().int().min(30).multipleOf(30),
  partySize: z.number().int().min(1).max(200),
  customerName: z.string().trim().min(1).max(50),
  school: z.string().trim().min(1).max(100),
  studentId: z.string().trim().min(1).max(50),
  phone: z.string().trim().min(9).max(20),
  bankAccount: z.string().trim().min(1).max(50),
  depositorName: z.string().trim().min(1).max(50),
  menuItems: z
    .array(z.object({ menuItemId: z.number().int(), quantity: z.number().int().min(1).max(50) }))
    .optional(),
  agreePrivacy: z.literal(true),
});

export type ReservationCreateInput = z.infer<typeof reservationCreateSchema>;

export const availabilityQuerySchema = z.object({
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  durationMinutes: z.coerce.number().int().min(30),
  partySize: z.coerce.number().int().min(1).max(200),
});

export const lookupQuerySchema = z.object({
  phone: z.string().trim().min(9).max(20),
  customerName: z.string().trim().min(1).max(50),
});

export const adminLoginSchema = z.object({
  username: z.string().trim().min(1),
  password: z.string().min(1),
});

export const tableUpsertSchema = z.object({
  name: z.string().trim().min(1).max(50),
  capacity: z.number().int().min(1).max(50),
  bufferMinutes: z.number().int().min(0).max(240),
  isActive: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const menuUpsertSchema = z.object({
  name: z.string().trim().min(1).max(100),
  price: z.number().int().min(0),
  category: z.string().trim().max(50).optional().nullable(),
  isAvailable: z.boolean().optional(),
  sortOrder: z.number().int().optional(),
});

export const settingsUpdateSchema = z.object({
  bankName: z.string().trim().max(50).optional(),
  bankAccount: z.string().trim().max(50).optional(),
  bankHolder: z.string().trim().max(50).optional(),
  depositPerTable: z.number().int().min(0).optional(),
});

export const reservationUpdateSchema = z.object({
  status: z.enum(["PENDING_DEPOSIT", "CONFIRMED", "CANCELLED", "COMPLETED", "NO_SHOW"]).optional(),
  depositStatus: z.enum(["PENDING", "CONFIRMED", "CANCELLED"]).optional(),
  memo: z.string().max(500).optional().nullable(),
});
