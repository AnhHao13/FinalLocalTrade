import { Logger } from '@nestjs/common';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import {
  normalizeOptionalBooleanEnvValue,
  normalizeOptionalCsvEnvValue,
  normalizeOptionalEnvValue,
  normalizeRequiredEnvValue,
} from '../../foundation/helpers';
import z from 'zod';

const logger = new Logger('EnvConfig');

const requiredEnvString = (minLength = 1) =>
  z.preprocess(normalizeRequiredEnvValue, z.string().min(minLength));

const optionalEnvString = (minLength = 1) =>
  z.preprocess(normalizeOptionalEnvValue, z.string().min(minLength).optional());

const optionalEnvUrl = () =>
  z.preprocess(normalizeOptionalEnvValue, z.string().url().optional());

const requiredEnvEmail = () =>
  z.preprocess(normalizeRequiredEnvValue, z.string().email());

const optionalEnvBoolean = () =>
  z.preprocess(normalizeOptionalBooleanEnvValue, z.boolean().optional());

const optionalEnvUrlArray = () =>
  z.preprocess(
    normalizeOptionalCsvEnvValue,
    z.array(z.string().url()).optional(),
  );

process.env.NODE_ENV = process.env.NODE_ENV || 'development';
const env = process.env.NODE_ENV;
const runtimeProfile = process.env.ENV_PROFILE?.trim().toLowerCase();

const profileFileMap: Record<string, string> = {
  local: '.env.local',
  staging: '.env.staging',
  production: '.env.production',
};

const resolvedProfileFile =
  runtimeProfile && profileFileMap[runtimeProfile]
    ? profileFileMap[runtimeProfile]
    : env === 'production'
      ? '.env.production'
      : undefined;

const envFiles = [
  '.env',
  ...(resolvedProfileFile ? [resolvedProfileFile] : []),
];

const existingEnvFiles = envFiles.filter((fileName) =>
  fs.existsSync(path.resolve(fileName)),
);

const mergedFileEnv = existingEnvFiles.reduce<Record<string, string>>(
  (acc, fileName) => {
    const parsed = dotenv.parse(fs.readFileSync(path.resolve(fileName)));
    return { ...acc, ...parsed };
  },
  {},
);

Object.entries(mergedFileEnv).forEach(([key, value]) => {
  // Keep explicit shell/runtime env values higher priority than .env files.
  if (process.env[key] === undefined) {
    process.env[key] = value;
  }
});

if (existingEnvFiles.length > 0) {
  logger.log(`Loaded: ${existingEnvFiles.join(' -> ')}`);
} else {
  logger.warn('No .env file found');
}

const configSchema = z.object({
  NODE_ENV: z.preprocess(
    normalizeRequiredEnvValue,
    z.enum(['development', 'test', 'production']).default('development'),
  ),
  ENV_PROFILE: z.preprocess(
    (value) => {
      const normalizedValue = normalizeOptionalEnvValue(value);
      return typeof normalizedValue === 'string'
        ? normalizedValue.toLowerCase()
        : normalizedValue;
    },
    z.enum(['local', 'staging', 'production']).optional(),
  ),
  PORT: z
    .preprocess(normalizeRequiredEnvValue, z.string().default('3000'))
    .transform(Number),
  APP_VERSION: z.preprocess(
    normalizeOptionalEnvValue,
    z.string().default('1.0.0'),
  ),
  TRUST_PROXY_HOPS: z.preprocess(
    normalizeOptionalEnvValue,
    z.coerce.number().int().min(0).default(0),
  ),
  CORS_ALLOWED_ORIGINS: optionalEnvUrlArray(),
  SESSION_COOKIE_DOMAIN: optionalEnvString(),
  SESSION_COOKIE_SECURE: optionalEnvBoolean(),

  DATABASE_URL: requiredEnvString(10),
  REDIS_URL: z.preprocess(
    normalizeRequiredEnvValue,
    z.string().default('redis://localhost:6379'),
  ),

  SESSION_SECRET: requiredEnvString(10),
  ACCESS_TOKEN_SECRET: requiredEnvString(32),
  REFRESH_TOKEN_SECRET: requiredEnvString(32),
  SECRET_API_KEY: requiredEnvString(32),

  ADMIN_NAME: requiredEnvString(3),
  ADMIN_EMAIL: requiredEnvEmail(),
  ADMIN_PASSWORD: requiredEnvString(8),
  ADMIN_PHONE_NUMBER: z.preprocess(
    normalizeRequiredEnvValue,
    z.string().min(10).max(15),
  ),

  RESEND_API_KEY: optionalEnvString(),

  GOOGLE_CLIENT_ID: optionalEnvString(10),
  GOOGLE_CLIENT_SECRET: optionalEnvString(10),
  GOOGLE_REDIRECT_URI: optionalEnvUrl(),
  GOOGLE_CLIENT_REDIRECT_URI: optionalEnvUrl(),

  FACEBOOK_APP_ID: optionalEnvString(5),
  FACEBOOK_APP_SECRET: optionalEnvString(5),
  FACEBOOK_REDIRECT_URI: optionalEnvUrl(),
  FACEBOOK_CLIENT_REDIRECT_URI: optionalEnvUrl(),

  // Twilio SMS (phone OTP delivery)
  TWILIO_ACCOUNT_SID: optionalEnvString(),
  TWILIO_AUTH_TOKEN: optionalEnvString(),
  TWILIO_PHONE_NUMBER: optionalEnvString(),

  // GiaoHangNhanh API
  GHN_API_TOKEN: optionalEnvString(10),
  GHN_SHOP_ID: optionalEnvString(), // Master shop ID (optional)
  GHN_API_URL: z.preprocess(
    normalizeRequiredEnvValue,
    z.string().url().default('https://online-gateway.ghn.vn/shiip/public-api'),
  ),

  // Goong Maps API
  GOONG_API_KEY: optionalEnvString(10),

  // AWS S3 + CloudFront (all optional — empty strings treated as unset)
  S3_REGION: z.preprocess(
    normalizeRequiredEnvValue,
    z.string().default('ap-southeast-1'),
  ),
  S3_BUCKET: optionalEnvString(3),
  S3_ACCESS_KEY: optionalEnvString(10),
  S3_SECRET_KEY: optionalEnvString(10),
  S3_ENDPOINT: optionalEnvUrl(),
  CLOUDFRONT_DOMAIN: optionalEnvString(),
  OPENAI_API_KEY: optionalEnvString(),
  OPENAI_MODEL: z.preprocess(
    normalizeRequiredEnvValue,
    z.string().default('gpt-5-mini'),
  ),

  // Payment gateways
  PAYMENT_MOCK_MODE: z.preprocess(
    normalizeOptionalBooleanEnvValue,
    z.boolean().default(false),
  ),

  MOMO_PARTNER_CODE: z.preprocess(
    normalizeRequiredEnvValue,
    z.string().default('MOMO'),
  ),
  MOMO_ACCESS_KEY: optionalEnvString(),
  MOMO_SECRET_KEY: optionalEnvString(),
  MOMO_ENDPOINT: z.preprocess(
    normalizeRequiredEnvValue,
    z
      .string()
      .url()
      .default('https://test-payment.momo.vn/v2/gateway/api/create'),
  ),
  MOMO_REFUND_ENDPOINT: z.preprocess(
    normalizeRequiredEnvValue,
    z
      .string()
      .url()
      .default('https://test-payment.momo.vn/v2/gateway/api/refund'),
  ),

  VNPAY_TMN_CODE: optionalEnvString(),
  VNPAY_HASH_SECRET: optionalEnvString(),
  VNPAY_PAYMENT_URL: z.preprocess(
    normalizeRequiredEnvValue,
    z
      .string()
      .url()
      .default('https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'),
  ),

  SEPAY_MERCHANT_ID: optionalEnvString(),
  SEPAY_API_KEY: optionalEnvString(),
  SEPAY_BANK_ACCOUNT_NO: optionalEnvString(),
  SEPAY_BANK_CODE: z.preprocess(
    normalizeRequiredEnvValue,
    z.string().default('VCB'),
  ),
  SEPAY_ACCOUNT_NAME: optionalEnvString(),
});

const result = configSchema.safeParse(process.env);

if (!result.success) {
  logger.error('Invalid environment variables:');
  const formatted = result.error.format();
  Object.entries(formatted)
    .filter(([key]) => key !== '_errors')
    .forEach(([key, val]) => {
      if (typeof val === 'object' && '_errors' in val) {
        logger.error(`- ${key}: ${val._errors?.join(', ') || 'Invalid'}`);
      }
    });
  process.exit(1);
}

export const envConfig = result.data;
export type EnvConfig = typeof envConfig;
