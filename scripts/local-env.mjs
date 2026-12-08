import { randomBytes } from 'node:crypto';
import { writeFileSync } from 'node:fs';

const target = new URL('../ecommerce-backend-main/.env', import.meta.url);
const token = () => randomBytes(32).toString('hex');
const password = `LT-${randomBytes(12).toString('hex')}a1!`;
const settings = {
  NODE_ENV: 'development',
  PORT: 3001,
  DATABASE_URL: 'postgresql://localtrade@127.0.0.1:55432/localtrade?schema=public',
  REDIS_URL: 'redis://127.0.0.1:56379',
  CORS_ALLOWED_ORIGINS: 'http://localhost:3000',
  SESSION_SECRET: token(),
  ACCESS_TOKEN_SECRET: token(),
  REFRESH_TOKEN_SECRET: token(),
  SECRET_API_KEY: token(),
  ADMIN_NAME: 'LocalTrade Admin',
  ADMIN_EMAIL: 'admin@localtrade.example',
  ADMIN_PASSWORD: password,
  ADMIN_PHONE_NUMBER: '0900000000',
  LOCALTRADE_DEMO_PASSWORD: password,
};
try {
  writeFileSync(target,
    Object.entries(settings).map(([key, value]) => `${key}=${JSON.stringify(value)}`).join('\n') + '\n',
    { flag: 'wx' });
  console.log('Đã tạo ecommerce-backend-main/.env.');
} catch (error) {
  if (error instanceof Error && error.code === 'EEXIST') console.log('Đọc cấu hình từ .env hiện tại.');
  else throw error;
}
