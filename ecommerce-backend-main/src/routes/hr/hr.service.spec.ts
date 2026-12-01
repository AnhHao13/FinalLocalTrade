import { Test, TestingModule } from '@nestjs/testing';
import { HRService } from './hr.service';
import { HRRepository } from './hr.repo';
import { ClockMethod } from 'src/shared/foundation';
import { HRErrors } from './hr.exception';

// ─── Mock Factory ─────────────────────────────────────────────────────────────

const buildAttendance = (overrides = {}) => ({
  id: 1,
  userId: 5,
  shopId: 1,
  clockIn: new Date('2026-03-19T08:00:00.000Z'),
  clockOut: null,
  totalMinutes: null,
  method: ClockMethod.QR,
  latitude: null,
  longitude: null,
  note: null,
  createdAt: new Date(),
  ...overrides,
});

const mockHRRepo = {
  findPendingClockIn: jest.fn(),
  clockIn: jest.fn(),
  clockOut: jest.fn(),
  findAttendanceRecords: jest.fn(),
  getAttendanceReport: jest.fn(),
  createShift: jest.fn(),
  getShifts: jest.fn(),
};

// ─── Tests ────────────────────────────────────────────────────────────────────

describe('HRService', () => {
  let service: HRService;

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        HRService,
        { provide: HRRepository, useValue: mockHRRepo },
      ],
    }).compile();

    service = module.get<HRService>(HRService);
  });

  // ─── clockIn ──────────────────────────────────────────────────────────────

  describe('clockIn', () => {
    it('creates an attendance record on first clock-in', async () => {
      mockHRRepo.findPendingClockIn.mockResolvedValue(null); // No existing clock-in
      const record = buildAttendance();
      mockHRRepo.clockIn.mockResolvedValue(record);

      const result = await service.clockIn(5, { method: ClockMethod.QR, shopId: 1 });

      expect(mockHRRepo.clockIn).toHaveBeenCalledWith(
        5,
        1,
        expect.any(Date),
        expect.any(Date),
        ClockMethod.QR,
        undefined
      );
      expect(result).toEqual(record);
    });

    it('throws AlreadyClockedIn when user has open attendance', async () => {
      mockHRRepo.findPendingClockIn.mockResolvedValue(buildAttendance()); // Open attendance

      await expect(
        service.clockIn(5, { method: ClockMethod.QR, shopId: 1 }),
      ).rejects.toThrow(HRErrors.AlreadyClockedIn());
    });
  });

  // ─── clockOut ─────────────────────────────────────────────────────────────

  describe('clockOut', () => {
    it('updates attendance with clockOut and calculates totalMinutes', async () => {
      const clockIn = new Date('2026-03-19T08:00:00.000Z');
      const openAttendance = buildAttendance({ clockIn });
      mockHRRepo.findPendingClockIn.mockResolvedValue(openAttendance);

      const updatedRecord = buildAttendance({
        clockIn,
        clockOut: new Date('2026-03-19T17:00:00.000Z'),
        totalMinutes: 540,
      });
      mockHRRepo.clockOut.mockResolvedValue(updatedRecord);

      const result = await service.clockOut(5, { method: ClockMethod.QR, shopId: 1 });

      const args = mockHRRepo.clockOut.mock.calls[0];
      expect(args[0]).toBe(openAttendance.id); // id
      expect(args[1]).toBeInstanceOf(Date); // now
      expect(args[2]).toBe(ClockMethod.QR); // method
      expect(args[3]).toBeGreaterThan(0); // totalMinutes
      expect(result).toEqual(updatedRecord);
    });

    it('throws NotClockedIn when user has no open attendance', async () => {
      mockHRRepo.findPendingClockIn.mockResolvedValue(null);

      await expect(
        service.clockOut(5, { method: ClockMethod.MANUAL, shopId: 1 }),
      ).rejects.toThrow(HRErrors.NotClockedIn());
    });
  });

  // ─── getAttendance ────────────────────────────────────────────────────────

  describe('getAttendance', () => {
    it('returns attendance records for user', async () => {
      const records = [buildAttendance()];
      mockHRRepo.findAttendanceRecords.mockResolvedValue(records);

      const result = await service.getAttendance(5, { shopId: 1 });

      expect(mockHRRepo.findAttendanceRecords).toHaveBeenCalledWith(
        5,
        1,
        undefined,
        undefined,
      );
      expect(result).toEqual(records);
    });

    it('filters by date range when provided', async () => {
      mockHRRepo.findAttendanceRecords.mockResolvedValue([]);

      await service.getAttendance(5, {
        shopId: 1,
        month: 3,
        year: 2026,
      });

      expect(mockHRRepo.findAttendanceRecords).toHaveBeenCalledWith(
        5,
        1,
        expect.any(Date),
        expect.any(Date),
      );
    });
  });

  // ─── createShift ─────────────────────────────────────────────────────────

  describe('createShift', () => {
    it('creates a shift with correct data', async () => {
      const shift = { id: 1, userId: 1, date: new Date(), startTime: '08:00', endTime: '12:00', note: 'Ca sáng', shopId: 1 };
      mockHRRepo.createShift.mockResolvedValue(shift);

      const result = await service.createShift(
        { userId: 1, shopId: 1, date: '2026-03-19', startTime: '08:00', endTime: '12:00', note: 'Ca sáng' } as any,
        1,
      );

      expect(mockHRRepo.createShift).toHaveBeenCalledWith(
        1,
        1,
        expect.any(Date),
        '08:00',
        '12:00',
        'Ca sáng'
      );
      expect(result).toEqual(shift);
    });
  });
});
