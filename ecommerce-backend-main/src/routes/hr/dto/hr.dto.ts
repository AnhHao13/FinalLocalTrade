import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

const MethodEnum = z.enum(['QR', 'PIN', 'MANUAL']).default('MANUAL');

const ClockInSchema = z.object({
  shopId: z.number().int().positive(),
  method: MethodEnum.optional(),
  qrCode: z.string().optional(), // QR code value for QR-based clock-in
  note: z.string().max(500).optional(),
});

const ClockOutSchema = z.object({
  shopId: z.number().int().positive(),
  method: MethodEnum.optional(),
});

const CreateShiftSchema = z.object({
  userId: z.number().int().positive(),
  shopId: z.number().int().positive(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
  endTime: z.string().regex(/^\d{2}:\d{2}$/),
  note: z.string().max(500).optional(),
});

const AttendanceQuerySchema = z.object({
  shopId: z.coerce.number().int().positive().optional(),
  month: z.coerce.number().int().min(1).max(12).optional(),
  year: z.coerce.number().int().min(2020).optional(),
});

const AttendanceReportQuerySchema = z.object({
  shopId: z.coerce.number().int().positive(),
  month: z.coerce.number().int().min(1).max(12),
  year: z.coerce.number().int().min(2020).optional(),
});

const ShiftQuerySchema = z.object({
  shopId: z.coerce.number().int().positive().optional(),
  userId: z.coerce.number().int().positive().optional(),
  date: z.string().optional(),
});

export class ClockInDto extends createZodDto(ClockInSchema) {}
export class ClockOutDto extends createZodDto(ClockOutSchema) {}
export class CreateShiftDto extends createZodDto(CreateShiftSchema) {}
export class AttendanceQueryDto extends createZodDto(AttendanceQuerySchema) {}
export class AttendanceReportQueryDto extends createZodDto(AttendanceReportQuerySchema) {}
export class ShiftQueryDto extends createZodDto(ShiftQuerySchema) {}
