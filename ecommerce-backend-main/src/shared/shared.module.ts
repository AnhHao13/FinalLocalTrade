import { Global, Module } from '@nestjs/common';
import { ThrottlerModule } from '@nestjs/throttler';
import { PrismaService } from './platform/services/prisma.service';
import { HashingService } from './platform/services/hashing.service';
import { TokenService } from './platform/services/token.service';
import { JwtModule } from '@nestjs/jwt';
import { AccessTokenGuard } from './http/guards/access-token.guard';
import { ApiKeyGuard } from './http/guards/api-key.guard';
import { APP_GUARD } from '@nestjs/core';
import { AuthenticationGuard } from './http/guards/authentication.guard';
import { EmailService } from './platform/services/email.service';
import { RedisService } from './platform/services/redis.service';
import { CacheService } from './platform/services/cache.service';
import { EncryptionService } from './platform/services/encryption.service';
import { IdempotencyService } from './platform/services/idempotency.service';
import { DistributedLockService } from './platform/services/distributed-lock.service';
import { SmsService } from './platform/services/sms.service';
import { S3StorageService } from './platform/services/s3-storage.service';
import { GhnService } from './platform/services/ghn.service';
import { GoongService } from './platform/services/goong.service';
import { SettingsService } from './platform/services/settings.service';
import { PermissionGuard } from './http/guards/permission.guard';
import { QueueModule } from './platform/queues/queue.module';
import { AppThrottlerGuard } from './http/guards/app-throttler.guard';
import { MetricsService } from './platform/services/metrics.service';
import { RolePermissionRepository, UserRepository } from './data/repositories';

const sharedServices = [
  PrismaService,
  RedisService,
  CacheService,
  HashingService,
  TokenService,
  EncryptionService,
  SettingsService,
  IdempotencyService,
  DistributedLockService,
  SmsService,
  S3StorageService,
  GhnService,
  GoongService,
  MetricsService,
  EmailService,
];

const sharedRepositories = [UserRepository, RolePermissionRepository];

@Global()
@Module({
  imports: [
    JwtModule,
    QueueModule,
    ThrottlerModule.forRoot({
      throttlers: [
        {
          name: 'default',
          ttl: 60_000,
          limit: 100,
          blockDuration: 60_000,
        },
      ],
      setHeaders: true,
      errorMessage: 'Validation.RateLimitExceeded',
    }),
  ],
  providers: [
    ...sharedServices,
    ...sharedRepositories,
    AccessTokenGuard,
    ApiKeyGuard,
    PermissionGuard,
    AppThrottlerGuard,
    {
      provide: APP_GUARD,
      useClass: AuthenticationGuard,
    },
    {
      provide: APP_GUARD,
      useClass: PermissionGuard,
    },
    {
      provide: APP_GUARD,
      useClass: AppThrottlerGuard,
    },
  ],
  exports: [...sharedServices, ...sharedRepositories, QueueModule],
})
export class SharedModule {}
