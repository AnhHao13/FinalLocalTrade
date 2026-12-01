import { Injectable } from '@nestjs/common';
import {
  collectDefaultMetrics,
  Counter,
  Gauge,
  Histogram,
  Registry,
} from 'prom-client';
import { envConfig } from '../config';

@Injectable()
export class MetricsService {
  private readonly registry = new Registry();

  private readonly httpRequestCounter = new Counter({
    name: 'ecommerce_backend_http_requests_total',
    help: 'Total number of processed HTTP requests',
    labelNames: ['method', 'route', 'status_code'] as const,
    registers: [this.registry],
  });

  private readonly httpRequestDuration = new Histogram({
    name: 'ecommerce_backend_http_request_duration_seconds',
    help: 'HTTP request duration in seconds',
    labelNames: ['method', 'route', 'status_code'] as const,
    buckets: [0.05, 0.1, 0.25, 0.5, 1, 2, 5],
    registers: [this.registry],
  });

  private readonly dependencyStatusGauge = new Gauge({
    name: 'ecommerce_backend_dependency_up',
    help: 'Dependency availability status (1 = up, 0 = down)',
    labelNames: ['dependency'] as const,
    registers: [this.registry],
  });

  private readonly appInfoGauge = new Gauge({
    name: 'ecommerce_backend_app_info',
    help: 'Static information about the running application',
    labelNames: ['service', 'version'] as const,
    registers: [this.registry],
  });

  constructor() {
    collectDefaultMetrics({
      register: this.registry,
      prefix: 'ecommerce_backend_',
    });

    this.appInfoGauge.set(
      {
        service: 'ecommerce-backend',
        version: envConfig.APP_VERSION,
      },
      1,
    );
  }

  recordHttpRequest(input: {
    method: string;
    route: string;
    statusCode: number;
    durationMs: number;
  }) {
    const labels = {
      method: input.method,
      route: input.route,
      status_code: String(input.statusCode),
    };

    this.httpRequestCounter.inc(labels, 1);
    this.httpRequestDuration.observe(labels, input.durationMs / 1000);
  }

  setDependencyStatus(dependency: string, isUp: boolean) {
    this.dependencyStatusGauge.set({ dependency }, isUp ? 1 : 0);
  }

  getContentType(): string {
    return this.registry.contentType;
  }

  async getMetrics(): Promise<string> {
    return this.registry.metrics();
  }
}
