import { Injectable, Logger, OnModuleInit } from '@nestjs/common';

import { EncryptionService } from './encryption.service';
import { PrismaService } from './prisma.service';

export const SETTING_DEFINITIONS = [
  { key: 'GMAIL_USER', group: 'email', secret: false },
  { key: 'GMAIL_APP_PASSWORD', group: 'email', secret: true },
  { key: 'EMAIL_FROM_NAME', group: 'email', secret: false },
  { key: 'SEPAY_BANK_CODE', group: 'sepay', secret: false },
  { key: 'SEPAY_BANK_ACCOUNT_NO', group: 'sepay', secret: false },
  { key: 'SEPAY_ACCOUNT_NAME', group: 'sepay', secret: false },
  { key: 'SEPAY_WEBHOOK_API_KEY', group: 'sepay', secret: true },
  { key: 'GHN_API_TOKEN', group: 'ghn', secret: true },
  { key: 'GOONG_API_KEY', group: 'goong', secret: true },
] as const;

export type SettingKey = (typeof SETTING_DEFINITIONS)[number]['key'];
export const SETTING_KEYS = SETTING_DEFINITIONS.map(({ key }) => key) as [
  SettingKey,
  ...SettingKey[],
];

@Injectable()
export class SettingsService implements OnModuleInit {
  private readonly logger = new Logger(SettingsService.name);
  private stored = new Map<SettingKey, string>();

  constructor(
    private readonly db: PrismaService,
    private readonly crypto: EncryptionService,
  ) {}

  async onModuleInit() {
    try {
      await this.reload();
    } catch (error) {
      this.logger.warn(`Settings not loaded: ${String(error)}`);
    }
  }

  get(key: SettingKey): string | undefined {
    return this.stored.get(key);
  }

  list() {
    return SETTING_DEFINITIONS.map(({ key, group, secret }) => {
      const value = this.get(key);
      return {
        key,
        group,
        secret,
        configured: Boolean(value),
        source: value ? 'admin' : 'none',
        value: secret ? null : (value ?? null),
      };
    });
  }

  async update(
    values: Partial<Record<SettingKey, string | null>>,
    userId: number,
  ) {
    const entries = Object.entries(values) as [SettingKey, string | null][];
    await this.db.$transaction(
      entries.map(([key, raw]) => {
        const value = raw?.trim();
        return value
          ? this.db.appSetting.upsert({
              where: { key },
              create: {
                key,
                value: this.crypto.encrypt(value),
                updatedById: userId,
              },
              update: {
                value: this.crypto.encrypt(value),
                updatedById: userId,
              },
            })
          : this.db.appSetting.deleteMany({ where: { key } });
      }),
    );
    await this.reload();
    this.logger.log(
      `Settings updated by user ${userId}: ${entries.map(([key]) => key).join(', ')}`,
    );
    return this.list();
  }

  private async reload() {
    const rows = await this.db.appSetting.findMany();
    const next = new Map<SettingKey, string>();
    for (const row of rows) {
      if (!SETTING_KEYS.includes(row.key as SettingKey)) continue;
      const value = this.crypto.decrypt(row.value);
      if (value === null)
        this.logger.warn(
          `Setting ${row.key} could not be decrypted (SESSION_SECRET changed?)`,
        );
      else next.set(row.key as SettingKey, value);
    }
    this.stored = next;
  }
}
