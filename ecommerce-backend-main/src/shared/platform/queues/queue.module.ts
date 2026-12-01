import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { envConfig } from '../config';
import { QUEUE_NAMES } from './queue.constants';
import { EmailProcessor } from './email.processor';
import { QueueService } from './queue.service';

/**
 * Parse Redis URL into ioredis-compatible connection options.
 * ioredis doesn't accept `{ url }` — it needs host/port/password/tls separately.
 */
function parseRedisUrl(url: string) {
  const parsed = new URL(url);
  return {
    host: parsed.hostname,
    port: Number(parsed.port) || 6379,
    password: parsed.password ? decodeURIComponent(parsed.password) : undefined,
    username:
      parsed.username && parsed.username !== 'default'
        ? parsed.username
        : undefined,
    ...(parsed.protocol === 'rediss:' ? { tls: {} } : {}),
    maxRetriesPerRequest: null, // Required by BullMQ workers
    connectTimeout: 10_000,
  };
}

@Module({
  imports: [
    BullModule.forRoot({
      connection: parseRedisUrl(envConfig.REDIS_URL),
      defaultJobOptions: {
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 500 },
      },
    }),
    BullModule.registerQueue({
      name: QUEUE_NAMES.EMAIL,
    }),
  ],
  providers: [EmailProcessor, QueueService],
  exports: [QueueService],
})
export class QueueModule {}
