import { Injectable } from '@nestjs/common';

import { PrismaService } from 'src/shared/platform';
import { ClockMethod } from 'src/shared/foundation';

@Injectable()
export class HRRepository {
  constructor(private readonly prisma: PrismaService) {}

  findPendingClockIn(userId: number, shopId: number, startOfDay: Date) {
    return this.prisma.attendance.findFirst({
      where: {
        userId,
        shopId,
        date: { gte: startOfDay },
        clockOut: null,
      },
    });
  }

  clockIn(
    userId: number,
    shopId: number,
    now: Date,
    today: Date,
    method: ClockMethod,
    note?: string,
  ) {
    return this.prisma.attendance.create({
      data: {
        userId,
        shopId,
        clockIn: now,
        date: today,
        clockInMethod: method,
        clockOutMethod: null,
        note: note ?? null,
      },
    });
  }

  clockOut(id: number, now: Date, method: ClockMethod, totalMinutes: number) {
    return this.prisma.attendance.update({
      where: { id },
      data: {
        clockOut: now,
        clockOutMethod: method,
        totalMinutes,
      },
    });
  }

  findAttendanceRecords(userId: number, shopId?: number, monthStart?: Date, monthEnd?: Date) {
    return this.prisma.attendance.findMany({
      where: {
        userId,
        ...(shopId ? { shopId } : {}),
        ...(monthStart && monthEnd
          ? {
              date: {
                gte: monthStart,
                lt: monthEnd,
              },
            }
          : {}),
      },
      orderBy: { date: 'desc' },
    });
  }

  getAttendanceReport(shopId: number, monthStart: Date, monthEnd: Date) {
    return this.prisma.attendance.findMany({
      where: {
        shopId,
        date: {
          gte: monthStart,
          lt: monthEnd,
        },
      },
      include: {
        user: { select: { id: true, name: true, email: true } },
      },
      orderBy: [{ date: 'asc' }, { clockIn: 'asc' }],
    });
  }

  createShift(
    userId: number,
    shopId: number,
    date: Date,
    startTime: string,
    endTime: string,
    note?: string,
  ) {
    return this.prisma.employeeShift.create({
      data: {
        userId,
        shopId,
        date,
        startTime,
        endTime,
        note: note ?? null,
      },
    });
  }

  getShifts(shopId?: number, userId?: number, fromDate?: Date) {
    return this.prisma.employeeShift.findMany({
      where: {
        ...(shopId ? { shopId } : {}),
        ...(userId ? { userId } : {}),
        ...(fromDate ? { date: { gte: fromDate } } : {}),
      },
      include: {
        user: { select: { id: true, name: true } },
      },
      orderBy: [{ date: 'asc' }, { startTime: 'asc' }],
    });
  }
}
