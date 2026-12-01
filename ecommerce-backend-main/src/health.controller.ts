import { Controller, Get } from '@nestjs/common';
import { envConfig } from 'src/shared/platform';
import { IsPublic } from 'src/shared/http';
import { PrismaService, RedisService } from 'src/shared/platform';
import { HealthErrors } from './health.exception';

/**
 * Health Check Response
 */
interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: string;
  uptime: number;
  services: {
    database: 'up' | 'down';
    redis: 'up' | 'down';
  };
  version: string;
}

/**
 * Health Controller
 *
 * ## Purpose
 * Provides health check endpoints for:
 * - Kubernetes liveness/readiness probes
 * - Load balancer health checks
 * - Monitoring systems
 *
 * ## Endpoints
 * - GET /health - Full health check
 * - GET /health/live - Liveness probe (is the app running?)
 * - GET /health/ready - Readiness probe (can the app serve traffic?)
 */
@Controller('health')
export class HealthController {
  private readonly startTime = Date.now();

  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  /**
   * Full health check with service status
   */
  @Get()
  @IsPublic()
  getHealth(): HealthCheckResponse {
    const dbStatus = this.prisma.isDatabaseConnected() ? 'up' : 'down';
    const redisStatus = this.redis.isAvailable() ? 'up' : 'down';

    const allHealthy = dbStatus === 'up' && redisStatus === 'up';
    const allDown = dbStatus === 'down' && redisStatus === 'down';

    return {
      status: allHealthy ? 'healthy' : allDown ? 'unhealthy' : 'degraded',
      timestamp: new Date().toISOString(),
      uptime: Math.floor((Date.now() - this.startTime) / 1000),
      services: {
        database: dbStatus,
        redis: redisStatus,
      },
      version: envConfig.APP_VERSION,
    };
  }

  /**
   * Liveness probe - Is the application running?
   *
   * Returns 200 if the app is alive (even if dependencies are down).
   * Kubernetes will restart the pod if this fails.
   */
  @Get('live')
  @IsPublic()
  getLiveness(): { status: 'ok' } {
    return { status: 'ok' };
  }

  /**
   * Readiness probe - Can the application serve traffic?
   *
   * Returns 200 only if critical dependencies are available.
   * Kubernetes will stop routing traffic if this fails.
   */
  @Get('ready')
  @IsPublic()
  getReadiness(): { status: 'ready' | 'not_ready' } {
    // Database is critical - if down, we can't serve requests
    const isReady = this.prisma.isDatabaseConnected();

    if (!isReady) {
      throw HealthErrors.ServiceNotReady();
    }

    return { status: 'ready' };
  }
}
