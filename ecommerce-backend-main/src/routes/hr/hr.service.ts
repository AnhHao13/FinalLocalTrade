import { Injectable } from '@nestjs/common';
import { ClockMethod } from 'src/shared/foundation';
import { HRRepository } from './hr.repo';
import { HRErrors } from './hr.exception';

import {
  ClockInDto,
  ClockOutDto,
  CreateShiftDto,
  AttendanceQueryDto,
  ShiftQueryDto,
  AttendanceReportQueryDto,
} from './dto/hr.dto';

@Injectable()
export class HRService {
  constructor(private readonly hrRepo: HRRepository) {}

  // ─── Clock In ─────────────────────────────────────────────────────────────

  async clockIn(userId: number, dto: ClockInDto) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Check if already clocked in today for this shop
    const existing = await this.hrRepo.findPendingClockIn(
      userId,
      dto.shopId,
      today,
    );

    if (existing) {
      throw HRErrors.AlreadyClockedIn();
    }

    const now = new Date();
    return this.hrRepo.clockIn(
      userId,
      dto.shopId,
      now,
      today,
      dto.method ?? ClockMethod.MANUAL,
      dto.note,
    );
  }

  // ─── Clock Out ────────────────────────────────────────────────────────────

  async clockOut(userId: number, dto: ClockOutDto) {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const attendance = await this.hrRepo.findPendingClockIn(
      userId,
      dto.shopId,
      today,
    );

    if (!attendance) {
      throw HRErrors.NotClockedIn();
    }

    const now = new Date();
    const totalMinutes = Math.floor(
      (now.getTime() - attendance.clockIn.getTime()) / 1000 / 60,
    );

    return this.hrRepo.clockOut(
      attendance.id,
      now,
      dto.method ?? ClockMethod.MANUAL,
      totalMinutes,
    );
  }

  // ─── Query Attendance ─────────────────────────────────────────────────────

  getAttendance(userId: number, query: AttendanceQueryDto) {
    let monthStart: Date | undefined;
    let monthEnd: Date | undefined;

    if (query.month) {
      const year = query.year ?? new Date().getFullYear();
      monthStart = new Date(
        `${year}-${String(query.month).padStart(2, '0')}-01`,
      );
      monthEnd = new Date(
        `${year}-${String((query.month % 12) + 1).padStart(2, '0')}-01`,
      );
    }

    return this.hrRepo.findAttendanceRecords(
      userId,
      query.shopId,
      monthStart,
      monthEnd,
    );
  }

  // ─── Admin Report ─────────────────────────────────────────────────────────

  getReport(query: AttendanceReportQueryDto) {
    const year = query.year ?? new Date().getFullYear();
    const monthStart = new Date(
      `${year}-${String(query.month).padStart(2, '0')}-01`,
    );
    const monthEnd = new Date(
      query.month === 12
        ? `${year + 1}-01-01`
        : `${year}-${String(query.month + 1).padStart(2, '0')}-01`,
    );

    return this.hrRepo.getAttendanceReport(query.shopId, monthStart, monthEnd);
  }

  // ─── Shifts ───────────────────────────────────────────────────────────────

  createShift(dto: CreateShiftDto, createdById: number) {
    void createdById; // Reserved for audit if needed
    return this.hrRepo.createShift(
      dto.userId,
      dto.shopId,
      new Date(dto.date),
      dto.startTime,
      dto.endTime,
      dto.note,
    );
  }

  getShifts(query: ShiftQueryDto) {
    return this.hrRepo.getShifts(
      query.shopId,
      query.userId,
      query.date ? new Date(query.date) : undefined,
    );
  }
}
