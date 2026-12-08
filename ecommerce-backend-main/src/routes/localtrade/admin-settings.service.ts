import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';

import {
  EmailService,
  SettingsService,
  type SettingKey,
} from 'src/shared/platform';

import { OcopService } from './ocop.service';

@Injectable()
export class AdminSettings {
  constructor(
    private readonly ocop: OcopService,
    private readonly settings: SettingsService,
    private readonly email: EmailService,
  ) {}

  async list(userId: number) {
    await this.requireAdmin(userId);
    return this.settings.list();
  }

  async update(
    userId: number,
    values: Partial<Record<SettingKey, string | null>>,
  ) {
    await this.requireAdmin(userId);
    return this.settings.update(values, userId);
  }

  async testEmail(userId: number, to: string) {
    await this.requireAdmin(userId);
    try {
      await this.email.sendNotice(
        to,
        '[LocalTrade] Email kiểm tra',
        'Cấu hình Gmail của LocalTrade đang hoạt động.',
      );
    } catch (error) {
      throw new BadRequestException(
        `Không gửi được email: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
    return { sent: true };
  }

  private async requireAdmin(userId: number) {
    if (!(await this.ocop.actor(userId)).admin) {
      throw new ForbiddenException('Chỉ quản trị viên được quản lý cài đặt.');
    }
  }
}
