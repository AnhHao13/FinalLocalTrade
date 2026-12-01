import {
  Body,
  Controller,
  Get,
  Post,
  Query,
} from '@nestjs/common';

import { ActiveUser } from 'src/shared/http';
import type { AccessTokenPayload } from 'src/shared/foundation';

import { HRService } from './hr.service';
import {
  ClockInDto,
  ClockOutDto,
  CreateShiftDto,
  AttendanceQueryDto,
  ShiftQueryDto,
  AttendanceReportQueryDto,
} from './dto/hr.dto';

@Controller('hr')
export class HRController {
  constructor(private readonly hrService: HRService) {}

  // ─── Attendance ───────────────────────────────────────────────────────────

  @Post('attendance/clock-in')
  clockIn(
    @Body() body: ClockInDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.hrService.clockIn(user.userId, body);
  }

  @Post('attendance/clock-out')
  clockOut(
    @Body() body: ClockOutDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.hrService.clockOut(user.userId, body);
  }

  @Get('attendance')
  getAttendance(
    @Query() query: AttendanceQueryDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.hrService.getAttendance(user.userId, query);
  }

  @Get('attendance/report')
  getReport(@Query() query: AttendanceReportQueryDto) {
    return this.hrService.getReport(query);
  }

  // ─── Shifts ───────────────────────────────────────────────────────────────

  @Post('shifts')
  createShift(
    @Body() body: CreateShiftDto,
    @ActiveUser() user: AccessTokenPayload,
  ) {
    return this.hrService.createShift(body, user.userId);
  }

  @Get('shifts')
  getShifts(@Query() query: ShiftQueryDto) {
    return this.hrService.getShifts(query);
  }
}
