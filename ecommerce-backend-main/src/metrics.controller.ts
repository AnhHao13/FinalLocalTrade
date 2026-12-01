import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { IsPublic, SkipResponseTransform } from 'src/shared/http';
import {
  MetricsService,
  PrismaService,
  RedisService,
} from 'src/shared/platform';

@Controller('metrics')
export class MetricsController {
  constructor(
    private readonly metricsService: MetricsService,
    private readonly prismaService: PrismaService,
    private readonly redisService: RedisService,
  ) {}

  @Get()
  @IsPublic()
  @SkipResponseTransform()
  async getMetrics(@Res() response: Response): Promise<void> {
    this.metricsService.setDependencyStatus(
      'database',
      this.prismaService.isDatabaseConnected(),
    );
    this.metricsService.setDependencyStatus(
      'redis',
      this.redisService.isAvailable(),
    );

    response.setHeader('Content-Type', this.metricsService.getContentType());
    response.send(await this.metricsService.getMetrics());
  }
}
