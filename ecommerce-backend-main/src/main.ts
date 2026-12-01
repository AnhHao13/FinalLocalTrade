import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { cleanupOpenApiDoc } from 'nestjs-zod';
import { Logger } from '@nestjs/common';
import session from 'express-session';
import { envConfig } from 'src/shared/platform';
import helmet from 'helmet';

async function bootstrap() {
  const logger = new Logger('Bootstrap');
  const runtimeProfile = envConfig.ENV_PROFILE;
  const enableSwagger =
    envConfig.NODE_ENV !== 'production' || runtimeProfile === 'staging';

  const app = await NestFactory.create(AppModule, {
    // Enable logging based on environment
    logger:
      envConfig.NODE_ENV === 'production'
        ? ['error', 'warn', 'log']
        : ['error', 'warn', 'log', 'debug', 'verbose'],
  });

  app.use(
    helmet({
      contentSecurityPolicy: envConfig.NODE_ENV === 'production',
      crossOriginEmbedderPolicy: false, // Allow embedding for OAuth flows
    }),
  );

  app
    .getHttpAdapter()
    .getInstance()
    .set('trust proxy', envConfig.TRUST_PROXY_HOPS);

  const allowedOrigins = envConfig.CORS_ALLOWED_ORIGINS?.length
    ? envConfig.CORS_ALLOWED_ORIGINS
    : envConfig.NODE_ENV === 'production'
      ? [
          envConfig.GOOGLE_CLIENT_REDIRECT_URI,
          envConfig.FACEBOOK_CLIENT_REDIRECT_URI,
        ]
          .filter((value): value is string => Boolean(value))
          .map((value) => new URL(value).origin)
      : ['http://localhost:3300', 'http://localhost:3000'];

  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: [
      'Content-Type',
      'Authorization',
      'X-Correlation-ID',
      'X-Request-ID',
    ],
    exposedHeaders: [
      'X-Correlation-ID',
      'X-RateLimit-Limit',
      'X-RateLimit-Remaining',
      'X-RateLimit-Reset',
    ],
  });

  app.use(
    session({
      secret: envConfig.SESSION_SECRET,
      resave: false,
      saveUninitialized: false,
      proxy: envConfig.TRUST_PROXY_HOPS > 0,
      name: 'sid', // Custom session cookie name (security through obscurity)
      cookie: {
        maxAge: 24 * 60 * 60 * 1000, // 24 hours
        httpOnly: true, // Prevent XSS access to cookie
        secure:
          envConfig.SESSION_COOKIE_SECURE ??
          envConfig.NODE_ENV === 'production',
        sameSite: 'lax', // CSRF protection
        domain: envConfig.SESSION_COOKIE_DOMAIN,
      },
    }),
  );

  const httpAdapter = app.getHttpAdapter().getInstance();
  httpAdapter.get('/', (_req, res) => {
    res.status(200).json({
      success: true,
      statusCode: 200,
      message: 'General.Ok',
      data: {
        service: 'ecommerce-backend',
        status: 'ok',
        health: '/api/health',
        docs: enableSwagger ? ['/docs', '/api/docs'] : [],
      },
    });
  });
  httpAdapter.head('/', (_req, res) => res.sendStatus(200));
  httpAdapter.get('/favicon.ico', (_req, res) => res.sendStatus(204));

  app.setGlobalPrefix('api');

  if (enableSwagger) {
    const config = new DocumentBuilder()
      .setTitle('E-Commerce API')
      .setDescription('Modern e-commerce backend')
      .setVersion(envConfig.APP_VERSION)
      .addBearerAuth()
      .addApiKey({ type: 'apiKey', name: 'X-API-Key', in: 'header' }, 'api-key')
      .build();

    const openApiDoc = SwaggerModule.createDocument(app, config);
    const cleaned = cleanupOpenApiDoc(openApiDoc);
    SwaggerModule.setup('docs', app, cleaned);
    SwaggerModule.setup('api/docs', app, cleaned);
  }

  app.enableShutdownHooks();

  const port = envConfig.PORT;
  await app.listen(port);

  logger.log(`Server running on http://localhost:${port}/api`);
  logger.log(`Environment: ${envConfig.NODE_ENV}`);

  if (enableSwagger) {
    logger.log(`Swagger docs: http://localhost:${port}/docs`);
    logger.log(`Swagger docs (api path): http://localhost:${port}/api/docs`);
  }
}

void bootstrap();
